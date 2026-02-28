from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import joblib
import numpy as np
import os

# Set root directory as the static folder so we can serve index.html, style.css, script.js
app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)

# Load the model and scaler
try:
    model = joblib.load('diabetes_model.pkl')
    scaler = joblib.load('scaler.pkl')
except Exception as e:
    print(f"Error loading model artifacts: {e}")

@app.route('/', methods=['GET'])
def index():
    # Serve index.html from current directory
    return send_from_directory('.', 'index.html')

# Note: The older version had a text response, but now it serves the file. 
# I'll double check the app.py content.

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        
        # Extract features from request
        features = [
            float(data['pregnancies']),
            float(data['glucose']),
            float(data['bloodPressure']),
            float(data['skinThickness']),
            float(data['insulin']),
            float(data['bmi']),
            float(data['pedigree']),
            float(data['age'])
        ]
        
        # Convert to numpy array and reshape
        features_array = np.array(features).reshape(1, -1)
        
        # Scale features
        features_scaled = scaler.transform(features_array)
        
        # Predict
        prediction = model.predict(features_scaled)
        probability = model.predict_proba(features_scaled)[0][1]
        
        result = {
            'prediction': int(prediction[0]),
            'probability': float(probability),
            'message': 'Positive for Diabetes' if prediction[0] == 1 else 'Negative for Diabetes'
        }
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    # Using 0.0.0.0 to make it accessible to everyone on the network if needed
    app.run(debug=True, port=5000)
