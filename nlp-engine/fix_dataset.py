import pandas as pd

# Parse broken CSV manually - last token is always the label
with open('app/data/dataset.csv', 'r', encoding='utf-8') as f:
    lines = f.readlines()

rows = []
for line in lines[1:]:  # skip header
    line = line.strip()
    if not line:
        continue
    # The label is always the very last value (-1, 0, or 1)
    last_comma = line.rfind(',')
    if last_comma == -1:
        continue
    text = line[:last_comma].strip().strip('"')
    label = line[last_comma+1:].strip().strip('"')
    try:
        label_int = int(label)
        rows.append({'text': text, 'label': label_int})
    except ValueError:
        continue

df = pd.DataFrame(rows)
df.to_csv('app/data/dataset_clean.csv', index=False, sep='|')
print(f'Saved {len(df)} clean rows')
print(df['label'].value_counts())
