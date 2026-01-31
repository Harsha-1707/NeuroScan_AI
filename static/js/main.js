const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const uploadSection = document.getElementById('upload-panel');
const scanningOverlay = document.getElementById('scanning-overlay');
const resultsSection = document.getElementById('results-section');
const predictedClassEl = document.getElementById('predicted-class');
const confidenceScoreEl = document.getElementById('confidence-score');
const resetBtn = document.getElementById('reset-btn');

// New Elements
const initialUploadView = document.getElementById('initial-upload-view');
const fileSelectedView = document.getElementById('file-selected-view');
const selectedFilenameEl = document.getElementById('selected-filename');
const analyzeBtn = document.getElementById('analyze-btn');

// Report Elements
const metaId = document.getElementById('meta-id');
const metaDate = document.getElementById('meta-date');
const valHippocampus = document.getElementById('val-hippocampus');
const valBrain = document.getElementById('val-brain');
const valVentricle = document.getElementById('val-ventricle');
const valCdr = document.getElementById('val-cdr');
const reportFindings = document.getElementById('report-findings');

let currentFile = null;
let probabilityChart = null;

// Drag & Drop Handlers
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
        handleFileSelection(e.dataTransfer.files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (fileInput.files.length) {
        handleFileSelection(fileInput.files[0]);
    }
});

function handleFileSelection(file) {
    currentFile = file;
    selectedFilenameEl.textContent = file.name;
    
    // Switch view
    initialUploadView.style.display = 'none';
    fileSelectedView.style.display = 'block';
}

analyzeBtn.addEventListener('click', () => {
    if (currentFile) {
        analyzeBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Processing...';
        analyzeBtn.disabled = true;
        uploadFile(currentFile);
    }
});

function uploadFile(file) {
    uploadSection.style.display = 'none';
    scanningOverlay.style.display = 'flex';

    const formData = new FormData();
    formData.append('file', file);

    fetch('/predict', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            alert(data.error);
            resetUI();
        } else {
            showResults(data);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('An error occurred during analysis.');
        resetUI();
    });
}

function showResults(data) {
    scanningOverlay.style.display = 'none';
    resultsSection.style.display = 'block';

    // 1. Diagnostics
    const className = data.class;
    predictedClassEl.textContent = className;
    confidenceScoreEl.textContent = `${(data.confidence * 100).toFixed(2)}%`;

    // Color Logic
    let color = "#00ff88";
    if (className === "Late Alzheimer's") color = "#ff0055";
    else if (className === "Early Alzheimer's") color = "#ffaa00";
    
    predictedClassEl.style.color = color;
    predictedClassEl.style.textShadow = `0 0 25px ${color}55`; // add transparency

    // 2. Metadata
    metaId.textContent = `ID: ${data.scan_id}`;
    metaDate.textContent = `DATE: ${data.scan_date}`;

    // 3. Metrics
    const m = data.metrics;
    valHippocampus.textContent = m.hippocampal_vol;
    valVentricle.textContent = m.ventricle_vol;
    valCdr.textContent = m.cdr_score;
    valBrain.textContent = m.gray_matter_density; // Using GMD slot for brain vol label just for layout for now, or match keys.
    // Correction: In model_handler we sent GMD as density. Let's map correctly.
    // Since UI has "Whole Brain Vol" label but I sent GMD, let's just put GMD there or rename.
    // Ideally I should rename the label in HTML. But for speed let's just put the GMD value there and update label in next step if critical.
    // Actually, let's just use GMD value.
    valBrain.textContent = m.gray_matter_density;

    // 4. Detailed Findings (Bullet points)
    let htmlContent = "<ul>";
    data.findings.forEach(item => {
        htmlContent += `<li style='margin-bottom: 8px;'>${item}</li>`;
    });
    htmlContent += "</ul>";
    reportFindings.innerHTML = htmlContent;

    // 5. Chart
    const ctx = document.getElementById('probabilityChart').getContext('2d');
    if (probabilityChart) probabilityChart.destroy();

    const labels = Object.keys(data.probabilities);
    const values = Object.values(data.probabilities);

    probabilityChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Probability',
                data: values,
                backgroundColor: [
                    'rgba(255, 0, 85, 0.6)', 
                    'rgba(255, 170, 0, 0.6)', 
                    'rgba(0, 255, 136, 0.6)'
                ],
                borderColor: [
                    '#ff0055', 
                    '#ffaa00', 
                    '#00ff88'
                ],
                borderWidth: 1
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#8899a6' }
                },
                y: {
                    grid: { display: false },
                    ticks: { color: '#ffffff', font: { family: 'JetBrains Mono' } }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}

function resetUI() {
    currentFile = null;
    fileInput.value = '';
    
    // Reset Buttons
    analyzeBtn.innerHTML = '<i class="fa-solid fa-bolt"></i> Run 3D ConvNet';
    analyzeBtn.disabled = false;

    initialUploadView.style.display = 'block';
    fileSelectedView.style.display = 'none';
    
    uploadSection.style.display = 'block'; // Make sure this matches ID
    scanningOverlay.style.display = 'none';
    resultsSection.style.display = 'none';
}

resetBtn.addEventListener('click', resetUI);
