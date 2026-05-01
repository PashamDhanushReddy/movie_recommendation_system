from flask import Flask, render_template, request, jsonify
import pandas as pd
import joblib
from sklearn.metrics.pairwise import linear_kernel
import os

app = Flask(__name__)

print("Loading models...")
tfidf_matrix = None
tfidf = None
movies = None
indices = None
svd_model = None

try:
    tfidf_matrix = joblib.load('models/tfidf_matrix.pkl')
    tfidf = joblib.load('models/tfidf_vectorizer.pkl')
    movies = pd.read_pickle('models/movies_df.pkl')
    indices = joblib.load('models/movie_indices.pkl')
    print("Models loaded successfully.")
except Exception as e:
    print(f"Error loading models: {e}")

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/search', methods=['GET'])
def search_movies():
    query = request.args.get('q', '').lower()
    if not query or movies is None:
        return jsonify([])
    results = movies[movies['title'].str.lower().str.contains(query, na=False)].head(10)
    return jsonify([{
        'id': row['movieId'],
        'title': row['title'],
        'genres': row['genres'].replace('|', ', '),
        'language': row.get('language', 'English')
    } for _, row in results.iterrows()])

@app.route('/api/recommend/content', methods=['GET'])
def get_content_recommendations():
    title = request.args.get('title', '')
    if title not in indices or tfidf_matrix is None:
        return jsonify({'error': 'Movie not found or models not loaded'})

    idx = indices[title]
    if isinstance(idx, pd.Series):
        idx = idx.iloc[0]

    cosine_sim = linear_kernel(tfidf_matrix[idx], tfidf_matrix).flatten()
    target_language = movies.iloc[idx]['language']
    sim_scores = list(enumerate(cosine_sim))
    filtered_sim_scores = []
    for i, score in sim_scores:
        if movies.iloc[i]['language'] == target_language and i != idx:
            filtered_sim_scores.append((i, score))
    filtered_sim_scores = sorted(filtered_sim_scores, key=lambda x: x[1], reverse=True)
    filtered_sim_scores = filtered_sim_scores[:10]
    movie_indices = [i[0] for i in filtered_sim_scores]
    recommended_movies = movies.iloc[movie_indices]
    return jsonify([{
        'id': int(row['movieId']),
        'title': row['title'],
        'genres': row['genres'].replace('|', ', '),
        'language': row['language'],
        'score': float(filtered_sim_scores[i][1])
    } for i, (_, row) in enumerate(recommended_movies.iterrows())])

if __name__ == '__main__':
    app.run(debug=True, port=5000)
