// Navigation logic
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });

    // Show target section
    const targetSection = document.getElementById(`${sectionId}-section`);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Update active nav link
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
        }
    });

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Attach listeners to nav links
document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const sectionId = link.getAttribute('href').substring(1);
        showSection(sectionId);
    });
});

let resultChart = null;

// Prediction logic
document.getElementById('predictionForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = document.getElementById('submitBtn');
    const resultCard = document.getElementById('resultCard');
    const resultTitle = document.getElementById('resultTitle');
    const resultMessage = document.getElementById('resultMessage');
    const probFill = document.getElementById('probFill');
    const probText = document.getElementById('probText');
    const recList = document.getElementById('recList');

    // Disable button and show loading state
    submitBtn.disabled = true;
    submitBtn.innerText = 'Calculating Prediction...';
    resultCard.style.display = 'none';

    const formData = {
        pregnancies: document.getElementById('pregnancies').value,
        glucose: document.getElementById('glucose').value,
        bloodPressure: document.getElementById('bloodPressure').value,
        skinThickness: document.getElementById('skinThickness').value,
        insulin: document.getElementById('insulin').value,
        bmi: document.getElementById('bmi').value,
        pedigree: document.getElementById('pedigree').value,
        age: document.getElementById('age').value
    };

    try {
        const response = await fetch('http://localhost:5000/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (data.error) {
            alert('Error: ' + data.error);
            return;
        }

        // Update UI with results
        resultCard.className = 'result-card ' + (data.prediction === 1 ? 'positive' : 'negative');
        resultTitle.innerText = data.prediction === 1 ? 'Diabetes Detected' : 'No Diabetes Detected';
        resultMessage.innerText = data.message;

        const probPositive = (data.probability * 100).toFixed(1);
        const probNegative = (100 - parseFloat(probPositive)).toFixed(1);
        probText.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-top: 10px; font-weight: 600;">
                <span style="color: var(--accent);">Positive: ${probPositive}%</span>
                <span style="color: var(--secondary);">Negative: ${probNegative}%</span>
            </div>
        `;

        // Generate Dynamic Recommendations
        recList.innerHTML = '';
        const recs = getRecommendations(data.prediction, formData);
        recs.forEach(rec => {
            const li = document.createElement('li');
            li.innerText = rec;
            recList.appendChild(li);
        });

        resultCard.style.display = 'block';

        // Trigger animations
        setTimeout(() => {
            probFill.style.width = probPositive + '%';
            updateChart(data.probability);
            resultCard.scrollIntoView({ behavior: 'smooth' });
        }, 300);

    } catch (error) {
        console.error('Fetch error:', error);
        alert('Connectivity issue: Please ensure the AI Backend is running.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = 'Get Prediction';
    }
});

function getRecommendations(prediction, data) {
    const recs = [];
    if (prediction === 1) {
        recs.push("Clinical screening: Schedule a professional diabetes screening immediately.");
        if (data.glucose > 140) recs.push("Hyperglycemia risk: Blood sugar levels are critically high. Monitor hourly.");
        if (data.bmi > 30) recs.push("Metabolic management: Obesity significantly increases diabetes complications. Consult a dietitian.");
        recs.push("Insulin sensitivity: Focus on low-carb, high-fiber intake to improve metabolic response.");
    } else {
        recs.push("Maintained Glycemic Control: Continue your current management strategies.");
        recs.push("Metabolic health: Schedule periodic fasting glucose tests to remain proactive.");
        if (data.glucose > 100) recs.push("Pre-diabetes prevention: Limit refined sugar to maintain current low-risk profile.");
        recs.push("Physical Activity: Regular exercise can help prevent the onset of late-age Type 2 diabetes.");
    }
    return recs;
}

function updateChart(probability) {
    const ctx = document.getElementById('resultChart').getContext('2d');

    if (resultChart) {
        resultChart.destroy();
    }

    resultChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Diabetes', 'No Diabetes'],
            datasets: [{
                data: [probability * 100, (1 - probability) * 100],
                backgroundColor: [
                    probability > 0.5 ? '#D32F2F' : '#0077B6',
                    '#E2E8F0'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            cutout: '70%',
            plugins: {
                legend: { display: false }
            }
        }
    });
}
