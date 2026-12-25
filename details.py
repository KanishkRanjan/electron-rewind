"""Public Electron data for Rewind. Requires authenticated GitHub CLI."""
import json
import subprocess
import time


def graphql(fields):
    query = 'query {repository(owner:"electron",name:"electron"){' + fields + '}}'
    for attempt in range(4):
        response = subprocess.run(['gh','api','graphql','-f','query=' + query],
                                  capture_output=True, text=True, timeout=100)
        if not response.returncode:
            return json.loads(response.stdout)['data']['repository']
        if attempt == 3:
            raise RuntimeError(response.stderr[:300])
        time.sleep(2 ** attempt)


def issue_index(cutoff):
    cursor = None
    result = {}
    while True:
        page = graphql('issues(first:100,orderBy:{field:CREATED_AT,direction:DESC},after:'
                       + json.dumps(cursor) + '){nodes{number createdAt author{login}} pageInfo{hasNextPage endCursor}}')['issues']
        for issue in page['nodes']:
            day = issue['createdAt'][:10]
            if day < '2026-01-01':
                return result
            if day <= cutoff and issue['author']:
                result.setdefault(issue['author']['login'].lower(), []).append(issue['number'])
        if not page['pageInfo']['hasNextPage']:
            return result
        cursor = page['pageInfo']['endCursor']


def enrich(snapshot):
    details = {}
    pulls = snapshot['pulls']
    for start in range(0, len(pulls), 30):
        group = pulls[start:start+30]
        query = ' '.join(f'p{pr}:pullRequest(number:{pr})' + '''{
          number additions deletions mergedAt
          reviews(first:100){nodes{author{login __typename} submittedAt} pageInfo{hasNextPage endCursor}}
          closingIssuesReferences(first:100){nodes{number closedAt repository{nameWithOwner}} pageInfo{hasNextPage endCursor}}
        }''' for pr, *_ in group)
        for p in graphql(query).values():
            for key, fields in [('reviews', 'author{login __typename} submittedAt'),
                                ('closingIssuesReferences', 'number closedAt repository{nameWithOwner}')]:
                cursor = p[key]['pageInfo']
                while cursor['hasNextPage']:
                    page = graphql('pullRequest(number:' + str(p['number']) + '){' + key +
                                   '(first:100,after:' + json.dumps(cursor['endCursor']) +
                                   '){nodes{' + fields + '}pageInfo{hasNextPage endCursor}}}')['pullRequest'][key]
                    p[key]['nodes'].extend(page['nodes'])
                    cursor = page['pageInfo']
            reviewers = sorted({r['author']['login'] for r in p['reviews']['nodes']
                                if r['author'] and r['author']['__typename'] == 'User'
                                and r['submittedAt'] and r['submittedAt'] <= p['mergedAt']})
            fixes = sorted({i['number'] for i in p['closingIssuesReferences']['nodes']
                            if i['repository']['nameWithOwner'] == 'electron/electron'
                            and i['closedAt'] and p['mergedAt'] <= i['closedAt']
                            and i['closedAt'][:10] <= snapshot['cutoff']})
            details[p['number']] = [p['additions'], p['deletions'], reviewers, fixes]
        if start % 300 == 0:
            print(len(details), 'PRs', flush=True)
    if len(details) != len(pulls):
        raise ValueError('Incomplete PR data')
    snapshot['details'] = details
    snapshot['filed'] = issue_index(snapshot['cutoff'])


if __name__ == '__main__':
    from pathlib import Path
    path = Path(__file__).with_name('snapshot.js')
    prefix = 'window.rewindSnapshot = '
    data = json.loads(path.read_text().removeprefix(prefix).strip().rstrip(';'))
    enrich(data)
    temp = path.with_suffix('.tmp')
    temp.write_text(prefix + json.dumps(data, separators=(',', ':')) + ';\n')
    temp.replace(path)
