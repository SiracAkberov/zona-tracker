// Canvas və Video elementləri
const canvas = document.getElementById('videoCanvas');
const ctx = canvas.getContext('2d');
const outputVideo = document.getElementById('outputVideo');
const videoUpload = document.getElementById('videoUpload');
const processVideoBtn = document.getElementById('processVideo');
const clearZoneBtn = document.getElementById('clearZone');
const saveZoneBtn = document.getElementById('saveZone');
const downloadReportBtn = document.getElementById('downloadReport');
const reportPreview = document.getElementById('reportPreview');
const reportBody = document.getElementById('reportBody');

// Zona üçün dəyişənlər
let isDrawing = false;
let zonePoints = [];
let currentZone = [];

// Canvas ölçüləri
function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    drawZone();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Zonanı çəkmək
canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseout', stopDrawing);

function startDrawing(e) {
    isDrawing = true;
    addPoint(e);
}

function draw(e) {
    if (!isDrawing) return;
    addPoint(e);
}

function stopDrawing() {
    isDrawing = false;
}

function addPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / canvas.width) * 100;
    const y = ((e.clientY - rect.top) / canvas.height) * 100;
    zonePoints.push({ x, y });
    drawZone();
}

function drawZone() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (zonePoints.length < 2) return;

    ctx.beginPath();
    ctx.moveTo(zonePoints[0].x * canvas.width / 100, zonePoints[0].y * canvas.height / 100);

    for (let i = 1; i < zonePoints.length; i++) {
        ctx.lineTo(zonePoints[i].x * canvas.width / 100, zonePoints[i].y * canvas.height / 100);
    }

    if (zonePoints.length > 2) {
        ctx.closePath();
    }

    ctx.strokeStyle = 'blue';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(0, 0, 255, 0.1)';
    ctx.fill();
}

function clearZone() {
    zonePoints = [];
    currentZone = [];
    drawZone();
}

async function saveZone() {
    if (zonePoints.length < 3) {
        alert("Zona çəkmək üçün ən azı 3 nöqtə lazımdır!");
        return;
    }
    currentZone = [...zonePoints];
    try {
        const response = await fetch('http://127.0.0.1:8000/set_zone', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ points: currentZone })
        });
        const data = await response.json();
        if (data.status === 'success') alert("Zona saxlanıldı!");
    } catch (error) {
        console.error('Error:', error);
        alert("Xəta baş verdi!");
    }
}

videoUpload.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const videoURL = URL.createObjectURL(file);
        videoPreview.src = videoURL;
        videoPreview.style.display = 'block';
        canvas.style.display = 'none';
        videoPreview.onloadedmetadata = function() {
            canvas.width = videoPreview.videoWidth;
            canvas.height = videoPreview.videoHeight;
            canvas.style.display = 'block';
            videoPreview.style.display = 'none';
            drawZone();
        };
    }
});

processVideoBtn.addEventListener('click', async function() {
    const file = videoUpload.files[0];
    if (!file) {
        alert("Zəhmət olmasa video seçin!");
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('http://127.0.0.1:8000/upload', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();

        if (data.status === 'success') {
            outputVideo.src = `http://127.0.0.1:8000/static/outputs/${data.output_video}`;
            outputVideo.style.display = 'block';

            const reportResponse = await fetch(`http://127.0.0.1:8000/static/outputs/${data.report_file}`);
            const csvText = await reportResponse.text();
            const rows = csvText.split('\n').slice(1);
            reportBody.innerHTML = '';
            rows.forEach(row => {
                if (row.trim() === '') return;
                const [track_id, entry_time, exit_time, status] = row.split(',');
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${track_id}</td>
                    <td>${entry_time}</td>
                    <td>${exit_time || 'Hələ zonada'}</td>
                    <td>${status}</td>
                `;
                reportBody.appendChild(tr);
            });
            reportPreview.style.display = 'block';
            downloadReportBtn.style.display = 'block';
            downloadReportBtn.onclick = function() {
                window.location.href = `http://127.0.0.1:8000/download/${data.report_file}`;
            };
        }
    } catch (error) {
        console.error('Error:', error);
        alert("Xəta baş verdi!");
    }
});

clearZoneBtn.addEventListener('click', clearZone);
saveZoneBtn.addEventListener('click', saveZone);