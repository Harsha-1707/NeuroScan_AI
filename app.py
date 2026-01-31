import os
from flask import Flask, render_template, request, jsonify
from werkzeug.utils import secure_filename
from model_handler import ModelHandler

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024 # 50MB max upload

# Ensure upload directory exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Initialize Model Handler
model_handler = ModelHandler()

ALLOWED_EXTENSIONS = {'nii', 'nii.gz', 'img', 'hdr', 'txt'} # Added txt for testing

def allowed_file(filename):
    if '.' not in filename:
        return False
    ext = filename.lower()
    return any(ext.endswith(f".{x}") for x in ALLOWED_EXTENSIONS)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        try:
            result = model_handler.predict(filepath)
            # Cleanup upload
            os.remove(filepath) 
            return jsonify(result)
        except Exception as e:
            return jsonify({'error': str(e)}), 500
            
    return jsonify({'error': 'File type not allowed'}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)
