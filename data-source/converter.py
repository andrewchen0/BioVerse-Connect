import pandas as pd
import json

df = pd.read_csv('scraped_results.csv')

js_data = df.to_dict(orient='records')

# make js file that contains json version of csv data
with open('data.js', 'w') as f:
    f.write('const postData = ')
    json.dump(js_data, f, indent=2)
    f.write(';')

# moved data.js to frontend folder