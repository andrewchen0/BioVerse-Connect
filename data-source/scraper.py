from Bio import Entrez
import pandas as pd
import time

# set email here (I replaced personal email with placeholder)
Entrez.email = "example@gmail.com"

publications = pd.read_csv('SB_publication_PMC.csv')
urls = publications['Link'].tolist()
authors_list = []
abstract_list = []

# process each url
for url in urls:
    
    print(f"processing: {url}")
    
    # extract pmc id
    pmc_id = url.split("/")[-2]
    
    # find pubmed id
    search_handle = Entrez.esearch(db="pubmed", term=f'{pmc_id}[PMC]')
    search_results = Entrez.read(search_handle)
    search_handle.close()
    
    # check if we found pubmed id
    if search_results['IdList']:
        pubmed_id = search_results['IdList'][0]
        print(f"found pubmed id: {pubmed_id}")
        
        # get article data
        handle = Entrez.efetch("pubmed", id=pubmed_id, retmode="xml")
        record = Entrez.read(handle)
        handle.close()
        
        # go to article information
        article_data = record['PubmedArticle'][0]['MedlineCitation']['Article']
        
        # extract authors
        authors = []
        if 'AuthorList' in article_data:
            for author in article_data['AuthorList']:
                last_name = author.get('LastName', '')
                first_name = author.get('ForeName', '')
                full_name = f"{last_name}, {first_name}".strip(', ')
                authors.append(full_name)
        
        # extract abstract
        abstract = ""
        if 'Abstract' in article_data:
            abstract_parts = article_data['Abstract']['AbstractText']
            if isinstance(abstract_parts, list):
                abstract = ' '.join(str(part) for part in abstract_parts)
            else:
                abstract = str(abstract_parts)
        
        # print results
        print(f"found {len(authors)} authors")
        print(f"abstract: {abstract[:100]}...")
        
    else:
        # no pubmed id found
        authors = ["no authors found"]
        abstract = "no abstract found"
        print("no pubmed record found for this pmc article")
    
    authors_list.append(authors)
    abstract_list.append(abstract)
    
    time.sleep(2)

# save results to csv
num_articles = len(authors_list)
titles = [publications.iloc[i]['Title'] for i in range(num_articles)]
urls = [publications.iloc[i]['Link'] for i in range(num_articles)]

results = pd.DataFrame({
    'Title': titles,
    'URL': urls,
    'Authors': authors_list,
    'Abstract': abstract_list
})

results.to_csv('scraped_results.csv', index=False)
print(f"finished scraping {num_articles} articles.")