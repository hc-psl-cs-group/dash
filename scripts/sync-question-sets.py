#!/usr/bin/env python3
"""Generate dashboard assets from the companion docs repository, or check for drift."""
import argparse
import csv
import io
import json
import re
from pathlib import Path


def read_scenarios(path):
    category = None
    result = {}
    text = path.read_text()
    for match in re.finditer(r'(?ms)^(## [^\n]+|### [^\n]+)\n(.*?)(?=^## |^### |\Z)', text):
        heading, body = match.groups()
        if heading.startswith('## '):
            category = heading[3:]
            continue
        item_id = heading.split()[1]
        if item_id == 'Q1':
            item_id = 'HP1'
        prompt = re.search(r'^\*\*Question:\*\* (.+)$', body, re.M)
        if not prompt:
            raise ValueError(f'Missing question in {path}: {item_id}')
        if item_id == 'HP1':
            options = [re.sub(r' \(flag\)$', '', s) for s in re.findall(r'^- (.+)$', body, re.M)]
        else:
            pairs = [(int(score), answer) for score, answer in re.findall(r'^- \(([0-3])\) (.+)$', body, re.M)]
            if sorted(score for score, _ in pairs) != [0, 1, 2, 3]:
                raise ValueError(f'Invalid score key: {path}: {item_id}')
            options = [answer for _, answer in sorted(pairs, reverse=True)] + ['Prefer not to answer']
        if item_id in result:
            raise ValueError(f'Duplicate ID {item_id}')
        result[item_id] = {'type': 'radio', 'id': item_id, 'question': prompt[1], 'options': options, 'category': category}
    if len(result) != 31 or 'HP1' not in result:
        raise ValueError(f'Expected 30 scenarios and HP1 in {path}')
    return result


def read_source_categories(path):
    category = None
    result = {}
    for line in path.read_text().splitlines():
        if line.startswith('## '):
            category = line[3:]
        match = re.match(r'^### G(\d+)\b', line)
        if match:
            result[int(match[1])] = category
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--docs', type=Path, required=True)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    public = Path(__file__).resolve().parents[1] / 'public'
    source = args.docs / 'question_sets'
    hierarchy = json.loads((source / 'category_hierarchy.json').read_text())
    category_by_item = {}
    group_by_category = {}
    for group in hierarchy['groups']:
        for category in group['categories']:
            if category in group_by_category:
                raise ValueError(f'Duplicate category {category}')
            group_by_category[category] = group['id']
    for category, numbers in hierarchy['categories'].items():
        for number in numbers:
            if number in category_by_item:
                raise ValueError(f'Duplicate item {number}')
            category_by_item[number] = category
    if sorted(category_by_item) != list(range(1, 31)) or set(group_by_category) != set(hierarchy['categories']):
        raise ValueError('Hierarchy must cover every item and category exactly once')
    source_categories = read_source_categories(source / '1_source_statements.md')
    if set(source_categories.values()) != set(hierarchy['categories']):
        raise ValueError('The nine original category names must be preserved')
    indicators = {n: item['id'] for item in hierarchy['indicators'] for n in item['items']}
    if sorted(indicators) != hierarchy['categories']['Security culture']:
        raise ValueError('Security culture must have separate, complete indicators')
    topics = json.loads((public / 'topics.json').read_text())
    quiz_text = (public / 'quiz-data.js').read_text()
    quiz = json.loads(quiz_text.split('=', 1)[1].strip().rstrip(';'))
    for role, prefix, filename in [('generic', 'GS', '2_generic_situations.md'), ('ml', 'M', '3_ml_engineer_situations.md'), ('sales', 'S', '4_sales_situations.md')]:
        questions = read_scenarios(source / filename)
        expected_ids = {f'{prefix}{n}' for n in range(1, 31)} | {'HP1'}
        if set(questions) != expected_ids:
            raise ValueError(f'Unexpected IDs in {filename}')
        # Keep the practice-bank order stable; category moves must not move the attention check.
        quiz[role]['questions'] = [{k: q[k] for k in ('type', 'id', 'question', 'options')} for old in quiz[role]['questions'] for q in [questions[old['id']]]]
        for topic in topics:
            n = topic['number']
            q = questions[f'{prefix}{n}']
            if q['category'] != category_by_item[n]:
                raise ValueError(f'Category mismatch in {filename}: {q["id"]}')
            topic['category'] = category_by_item[n]
            topic['sourceCategory'] = source_categories[n]
            topic['group'] = group_by_category[topic['category']]
            topic['indicator'] = indicators.get(n)
            topic['forms'][role] = {'id': q['id'], 'question': q['question'], 'options': list(reversed(q['options'][:-1]))}
    if sorted(t['number'] for t in topics) != list(range(1, 31)):
        raise ValueError('Dashboard topics must cover each item exactly once')
    outputs = {
        'topics.json': json.dumps(topics, indent=2, ensure_ascii=False) + '\n',
        'data.js': '/* Generated from docs/question_sets by scripts/sync-question-sets.py. */\nwindow.HCPSL_TOPICS = ' + json.dumps(topics, ensure_ascii=False, separators=(',', ':')) + ';\n',
        'quiz-data.js': 'window.HCPSL_QUIZ = ' + json.dumps(quiz, ensure_ascii=False) + ';\n',
        'category-hierarchy.json': json.dumps(hierarchy, indent=2) + '\n',
        'category-data.js': '/* Generated from docs/question_sets/category_hierarchy.json. */\nwindow.HCPSL_HIERARCHY = ' + json.dumps(hierarchy, ensure_ascii=False, separators=(',', ':')) + ';\n',
    }
    # The downloadable example is not the chart source, but its wording must agree.
    csv_path = public / 'simulierter-durchgang.csv'
    with csv_path.open(newline='') as handle:
        reader = csv.DictReader(handle)
        fields = reader.fieldnames
        rows = list(reader)
    forms = {form['id']: form for topic in topics for form in topic['forms'].values()}
    for row in rows:
        form = forms[row['Question ID']]
        row['Question'] = form['question']
        if row['Selected answer'] not in form['options'] + ['Prefer not to answer']:
            raise ValueError('Example CSV answer is not in the question: ' + row['Question ID'])
    output = io.StringIO(newline='')
    writer = csv.DictWriter(output, fieldnames=fields, quoting=csv.QUOTE_ALL, lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    outputs['simulierter-durchgang.csv'] = output.getvalue()
    different = []
    for filename, content in outputs.items():
        path = public / filename
        if not path.exists() or path.read_bytes() != content.encode():
            different.append(filename)
            if not args.check:
                path.write_text(content)
    if args.check and different:
        raise SystemExit('Question data differs from docs: ' + ', '.join(different))
    print('Verified 90 scenario variants, 3 quality checks, 30 item mappings and 9 original category labels.' if args.check else 'Generated: ' + (', '.join(different) or 'already synchronized'))


if __name__ == '__main__':
    main()
