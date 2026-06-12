// Fullscreen Hand Tracking - Clean Version
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let hands;
let video;
let isRunning = false;

// Resize canvas to window size
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Setup video stream
async function setupVideo() {
    try {
        video = document.createElement('video');
        video.setAttribute('autoplay', '');
        video.setAttribute('playsinline', '');
        
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 1280, height: 720 }
        });
        
        video.srcObject = stream;
        
        await new Promise(resolve => {
            video.onloadedmetadata = resolve;
        });
        
        console.log('Video ready!');
        return true;
    } catch (e) {
        console.error('Camera error:', e);
        return false;
    }
}

// Initialize MediaPipe Hands
async function initHands() {
    try {
        hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }
        });

        hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 0,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        hands.onResults(onResults);
        console.log('Hands initialized!');
    } catch (e) {
        console.error('Hands init error:', e);
        throw e;
    }
}

// Hand skeleton connections
const CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [0, 9], [9, 10], [10, 11], [11, 12],
    [0, 13], [13, 14], [14, 15], [15, 16],
    [0, 17], [17, 18], [18, 19], [19, 20],
    [5, 9], [9, 13], [13, 17]
];

// Finger tip indices
const FINGER_TIPS = [4, 8, 12, 16, 20];

// Process detection results
function onResults(results) {
    // Draw video on full canvas
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const allHands = [];

        // Draw all detected hands
        results.multiHandLandmarks.forEach((landmarks, idx) => {
            const scaled = landmarks.map(lm => ({
                x: lm.x * canvas.width,
                y: lm.y * canvas.height,
                z: lm.z || 0
            }));

            allHands.push(scaled);
            drawHandSkeleton(scaled);
            drawFingerTips(scaled);
        });

        // Draw connectivity between hands if both present
        if (allHands.length === 2) {
            drawHandConnectivity(allHands[0], allHands[1]);
        }
    }
}

// Draw hand skeleton lines (orange-yellow)
function drawHandSkeleton(landmarks) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    CONNECTIONS.forEach(([start, end]) => {
        const from = landmarks[start];
        const to = landmarks[end];

        // Glow layers
        for (let i = 0; i < 4; i++) {
            ctx.strokeStyle = `rgba(255, 140, 50, ${0.15 - i * 0.03})`;
            ctx.lineWidth = 12 + i * 8;
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.stroke();
        }

        // Main line (orange-yellow gradient)
        const gradient = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
        gradient.addColorStop(0, 'rgba(255, 120, 40, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 180, 80, 1)');
        gradient.addColorStop(1, 'rgba(255, 120, 40, 1)');
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();

        // Bright inner core
        ctx.strokeStyle = 'rgba(255, 240, 150, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
    });
}

// Draw finger tips as light yellow dots only (NO BUBBLES)
function drawFingerTips(landmarks) {
    FINGER_TIPS.forEach(tipIdx => {
        const tip = landmarks[tipIdx];

        // Light yellow dot only - NO BUBBLES
        ctx.fillStyle = 'rgba(255, 240, 150, 0.95)';
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 5, 0, Math.PI * 2);
        ctx.fill();

        // Very subtle glow
        ctx.fillStyle = 'rgba(255, 240, 150, 0.3)';
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 8, 0, Math.PI * 2);
        ctx.fill();
    });
}

// Draw connectivity between two hands
function drawHandConnectivity(hand1, hand2) {
    FINGER_TIPS.forEach(tipIdx => {
        const tip1 = hand1[tipIdx];
        const tip2 = hand2[tipIdx];

        // Glow layers
        for (let i = 0; i < 3; i++) {
            ctx.strokeStyle = `rgba(255, 180, 80, ${0.1 - i * 0.03})`;
            ctx.lineWidth = 14 + i * 8;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(tip1.x, tip1.y);
            ctx.lineTo(tip2.x, tip2.y);
            ctx.stroke();
        }

        // Main connection line (orange-yellow)
        const gradient = ctx.createLinearGradient(tip1.x, tip1.y, tip2.x, tip2.y);
        gradient.addColorStop(0, 'rgba(255, 140, 50, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 200, 100, 1)');
        gradient.addColorStop(1, 'rgba(255, 140, 50, 1)');
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tip1.x, tip1.y);
        ctx.lineTo(tip2.x, tip2.y);
        ctx.stroke();

        // Bright core
        ctx.strokeStyle = 'rgba(255, 245, 160, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tip1.x, tip1.y);
        ctx.lineTo(tip2.x, tip2.y);
        ctx.stroke();
    });

    // Connect palms
    const palm1 = hand1[0];
    const palm2 = hand2[0];

    for (let i = 0; i < 2; i++) {
        ctx.strokeStyle = `rgba(255, 160, 60, ${0.1 - i * 0.05})`;
        ctx.lineWidth = 12 + i * 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(palm1.x, palm1.y);
        ctx.lineTo(palm2.x, palm2.y);
        ctx.stroke();
    }

    const palmGradient = ctx.createLinearGradient(palm1.x, palm1.y, palm2.x, palm2.y);
    palmGradient.addColorStop(0, 'rgba(255, 130, 40, 1)');
    palmGradient.addColorStop(0.5, 'rgba(255, 190, 90, 1)');
    palmGradient.addColorStop(1, 'rgba(255, 130, 40, 1)');

    ctx.strokeStyle = palmGradient;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(palm1.x, palm1.y);
    ctx.lineTo(palm2.x, palm2.y);
    ctx.stroke();
}

// Detection loop
async function detectLoop() {
    if (!isRunning) return;

    try {
        await hands.send({ image: video });
    } catch (e) {
        console.error('Detection error:', e);
    }

    requestAnimationFrame(detectLoop);
}

// Initialize everything
async function init() {
    console.log('Initializing...');
    
    // Wait for Hands library
    let wait = 0;
    while (typeof Hands === 'undefined') {
        if (wait++ > 30) {
            console.error('Library load timeout');
            return;
        }
        await new Promise(r => setTimeout(r, 500));
    }

    console.log('Hands library found!');

    // Setup video
    const videoOk = await setupVideo();
    if (!videoOk) return;

    // Init hands
    try {
        await initHands();
    } catch (e) {
        console.error('Failed to init hands:', e);
        return;
    }

    console.log('Ready! Starting detection...');
    isRunning = true;
    detectLoop();
}

// Start on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Cleanup on unload
window.addEventListener('beforeunload', () => {
    if (video && video.srcObject) {
        video.srcObject.getTracks().forEach(t => t.stop());
    }
});

