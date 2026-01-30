// Mock data - 12 months of messaging activity
const data = {
    "2024-01": { "Mom": 847, "Sarah": 612, "Jake": 423, "Alex": 298, "Chris": 156, "Tyler": 142, "Kim": 98, "Jordan": 87, "Pat": 54, "Sam": 32 },
    "2024-02": { "Mom": 623, "Sarah": 891, "Jake": 312, "Alex": 445, "Chris": 234, "Tyler": 98, "Kim": 156, "Jordan": 67, "Pat": 89, "Sam": 45, "Riley": 123 },
    "2024-03": { "Mom": 534, "Sarah": 756, "Jake": 567, "Alex": 389, "Chris": 445, "Tyler": 76, "Kim": 234, "Jordan": 123, "Riley": 267, "Casey": 89 },
    "2024-04": { "Mom": 445, "Sarah": 623, "Jake": 789, "Alex": 234, "Chris": 512, "Kim": 345, "Jordan": 198, "Riley": 445, "Casey": 156, "Morgan": 78 },
    "2024-05": { "Mom": 567, "Sarah": 534, "Jake": 891, "Alex": 178, "Chris": 623, "Kim": 289, "Riley": 567, "Casey": 234, "Morgan": 145, "Quinn": 89 },
    "2024-06": { "Mom": 712, "Sarah": 445, "Jake": 756, "Chris": 734, "Kim": 198, "Riley": 689, "Casey": 312, "Morgan": 234, "Quinn": 167, "Avery": 112 },
    "2024-07": { "Mom": 623, "Sarah": 567, "Jake": 623, "Chris": 845, "Riley": 812, "Casey": 445, "Morgan": 312, "Quinn": 245, "Avery": 198, "Taylor": 134 },
    "2024-08": { "Mom": 534, "Sarah": 689, "Jake": 534, "Chris": 756, "Riley": 923, "Casey": 534, "Morgan": 389, "Quinn": 312, "Avery": 267, "Taylor": 198 },
    "2024-09": { "Mom": 712, "Sarah": 812, "Jake": 445, "Chris": 623, "Riley": 845, "Casey": 623, "Morgan": 445, "Quinn": 389, "Avery": 312, "Taylor": 267 },
    "2024-10": { "Mom": 845, "Sarah": 923, "Jake": 534, "Chris": 534, "Riley": 756, "Casey": 712, "Morgan": 534, "Quinn": 445, "Avery": 389, "Taylor": 312 },
    "2024-11": { "Mom": 923, "Sarah": 845, "Jake": 623, "Chris": 445, "Riley": 689, "Casey": 789, "Morgan": 623, "Quinn": 512, "Avery": 445, "Taylor": 389 },
    "2024-12": { "Mom": 1012, "Sarah": 756, "Jake": 712, "Chris": 389, "Riley": 623, "Casey": 867, "Morgan": 712, "Quinn": 589, "Avery": 512, "Taylor": 445 }
};

const months = Object.keys(data);

// Color palette for contacts
const colorPalette = [
    '#667eea', '#f5576c', '#4facfe', '#43e97b', '#fa709a',
    '#a18cd1', '#ff9a9e', '#fcb69f', '#66a6ff', '#d299c2',
    '#89f7fe', '#cd9cf2'
];

// Assign consistent colors to contacts
const contactColors = {};
let colorIndex = 0;

function getContactColor(name) {
    if (!(name in contactColors)) {
        contactColors[name] = colorPalette[colorIndex % colorPalette.length];
        colorIndex++;
    }
    return contactColors[name];
}

// Pre-assign colors for all contacts
Object.values(data).forEach(monthData => {
    Object.keys(monthData).forEach(name => getContactColor(name));
});

// Calculate max messages in any single month (for spawn rate normalization)
let maxMonthlyMessages = 0;
Object.values(data).forEach(monthData => {
    Object.values(monthData).forEach(count => {
        if (count > maxMonthlyMessages) maxMonthlyMessages = count;
    });
});

// Particle class
class Particle {
    constructor(x, y, name, color, size) {
        this.x = x;
        this.y = y;
        this.name = name;
        this.color = color;
        this.size = size;
        this.vx = (Math.random() - 0.5) * 0.5; // Slight horizontal drift
        this.vy = 1 + Math.random() * 0.5; // Gravity/fall speed
        this.opacity = 1;
        this.rotation = Math.random() * Math.PI * 2;
    }

    update(canvasHeight) {
        this.x += this.vx;
        this.vy += 0.02; // Gravity acceleration
        this.y += this.vy;
        this.vx *= 0.99; // Air resistance on horizontal

        // Fade out in bottom third
        const fadeStart = canvasHeight * 0.6;
        if (this.y > fadeStart) {
            this.opacity = Math.max(0, 1 - (this.y - fadeStart) / (canvasHeight - fadeStart));
        }
    }

    draw(ctx) {
        if (this.opacity <= 0) return;

        ctx.save();
        ctx.globalAlpha = this.opacity;

        // Glow effect
        ctx.shadowColor = this.color;
        ctx.shadowBlur = this.size * 0.5;

        // Draw circle
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();

        // Draw name inside circle
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'white';
        ctx.font = `bold ${Math.max(8, this.size * 0.5)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Truncate name if needed
        const maxChars = Math.floor(this.size / 5);
        const displayName = this.name.length > maxChars && maxChars > 2
            ? this.name.substring(0, maxChars - 1) + '.'
            : this.name;
        ctx.fillText(displayName, this.x, this.y);

        ctx.restore();
    }

    isAlive(canvasHeight) {
        return this.opacity > 0 && this.y < canvasHeight + this.size;
    }
}

// Main visualization controller
class FireworksVisualization {
    constructor() {
        this.canvas = document.getElementById('particleCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.leaderboard = document.getElementById('leaderboard');
        this.timeline = document.getElementById('timeline');
        this.playPauseBtn = document.getElementById('playPause');
        this.speedSlider = document.getElementById('speedSlider');
        this.speedValue = document.getElementById('speedValue');
        this.autoReplayCheckbox = document.getElementById('autoReplay');

        this.particles = [];
        this.time = 0; // 0-100 representing Jan-Dec
        this.isPlaying = false;
        this.speed = 1;
        this.lastFrameTime = 0;
        this.spawnAccumulators = {}; // Track spawn timing per contact

        // Initialize spawn accumulators for all contacts
        Object.keys(contactColors).forEach(name => {
            this.spawnAccumulators[name] = Math.random(); // Randomize initial offset
        });

        this.setupCanvas();
        this.setupEventListeners();
        this.updateLeaderboard();
        this.animate();
    }

    setupCanvas() {
        const resize = () => {
            const rect = this.canvas.parentElement.getBoundingClientRect();
            this.canvas.width = rect.width * window.devicePixelRatio;
            this.canvas.height = rect.height * window.devicePixelRatio;
            this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
            this.displayWidth = rect.width;
            this.displayHeight = rect.height;
        };
        resize();
        window.addEventListener('resize', resize);
    }

    setupEventListeners() {
        this.playPauseBtn.addEventListener('click', () => this.togglePlayback());

        this.timeline.addEventListener('input', (e) => {
            this.time = parseFloat(e.target.value);
            this.updateLeaderboard();
        });

        this.speedSlider.addEventListener('input', (e) => {
            this.speed = parseFloat(e.target.value);
            this.speedValue.textContent = `${this.speed}x`;
        });

        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            switch(e.key) {
                case ' ':
                    e.preventDefault();
                    this.togglePlayback();
                    break;
                case 'ArrowLeft':
                    this.time = Math.max(0, this.time - 5);
                    this.timeline.value = this.time;
                    this.updateLeaderboard();
                    break;
                case 'ArrowRight':
                    this.time = Math.min(100, this.time + 5);
                    this.timeline.value = this.time;
                    this.updateLeaderboard();
                    break;
                case 'Home':
                    this.time = 0;
                    this.timeline.value = this.time;
                    this.particles = [];
                    this.updateLeaderboard();
                    break;
                case 'End':
                    this.time = 100;
                    this.timeline.value = this.time;
                    this.updateLeaderboard();
                    break;
            }
        });
    }

    togglePlayback() {
        this.isPlaying = !this.isPlaying;
        this.playPauseBtn.innerHTML = this.isPlaying ? '&#10074;&#10074;' : '&#9654;';
    }

    // Get interpolated message count for a contact at a specific time
    getMessageRate(name, time) {
        const monthIndex = (time / 100) * 11; // 0-11
        const lowerMonth = Math.floor(monthIndex);
        const upperMonth = Math.min(11, lowerMonth + 1);
        const fraction = monthIndex - lowerMonth;

        const lowerData = data[months[lowerMonth]] || {};
        const upperData = data[months[upperMonth]] || {};

        const lowerCount = lowerData[name] || 0;
        const upperCount = upperData[name] || 0;

        // Interpolate between months
        return lowerCount + (upperCount - lowerCount) * fraction;
    }

    // Get cumulative messages for a contact up to current time
    getCumulativeMessages(name, time) {
        const monthIndex = (time / 100) * 11;
        let cumulative = 0;

        for (let i = 0; i <= Math.floor(monthIndex); i++) {
            const monthData = data[months[i]] || {};
            if (i < Math.floor(monthIndex)) {
                cumulative += monthData[name] || 0;
            } else {
                // Partial month
                const fraction = monthIndex - Math.floor(monthIndex);
                cumulative += (monthData[name] || 0) * fraction;
            }
        }

        return cumulative;
    }

    // Calculate particle size based on cumulative messages
    getParticleSize(name, time) {
        const cumulative = this.getCumulativeMessages(name, time);
        const maxCumulative = this.getMaxCumulativeAtTime(time);

        // Size range: 15-50 pixels based on relative cumulative count
        const minSize = 15;
        const maxSize = 50;
        const ratio = maxCumulative > 0 ? cumulative / maxCumulative : 0;
        return minSize + ratio * (maxSize - minSize);
    }

    getMaxCumulativeAtTime(time) {
        let maxCumulative = 0;
        Object.keys(contactColors).forEach(name => {
            const cumulative = this.getCumulativeMessages(name, time);
            if (cumulative > maxCumulative) maxCumulative = cumulative;
        });
        return maxCumulative;
    }

    spawnParticles(deltaTime) {
        if (!this.isPlaying) return;

        const baseSpawnRate = 0.003 * this.speed; // Base spawns per ms per contact

        Object.keys(contactColors).forEach(name => {
            const messageRate = this.getMessageRate(name, this.time);
            const spawnProbability = (messageRate / maxMonthlyMessages) * baseSpawnRate * deltaTime;

            this.spawnAccumulators[name] += spawnProbability;

            while (this.spawnAccumulators[name] >= 1) {
                this.spawnAccumulators[name] -= 1;

                const x = Math.random() * this.displayWidth;
                const y = -20; // Start above canvas
                const size = this.getParticleSize(name, this.time);
                const color = getContactColor(name);

                this.particles.push(new Particle(x, y, name, color, size));
            }
        });
    }

    updateParticles() {
        this.particles = this.particles.filter(particle => {
            particle.update(this.displayHeight);
            return particle.isAlive(this.displayHeight);
        });
    }

    render() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.displayWidth, this.displayHeight);

        // Draw gradient background
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.displayHeight);
        gradient.addColorStop(0, '#0f0c29');
        gradient.addColorStop(1, '#1a1a2e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.displayWidth, this.displayHeight);

        // Draw particles
        this.particles.forEach(particle => particle.draw(this.ctx));
    }

    updateLeaderboard() {
        // Calculate cumulative messages for all contacts
        const leaderboardData = [];
        Object.keys(contactColors).forEach(name => {
            const cumulative = this.getCumulativeMessages(name, this.time);
            if (cumulative > 0) {
                leaderboardData.push({
                    name,
                    count: Math.round(cumulative),
                    color: getContactColor(name)
                });
            }
        });

        // Sort by count descending
        leaderboardData.sort((a, b) => b.count - a.count);

        // Show top 5
        const top5 = leaderboardData.slice(0, 5);

        this.leaderboard.innerHTML = top5.map((contact, index) => `
            <div class="leaderboard-item ${index === 0 ? 'gold' : ''}">
                <span class="leaderboard-rank">${index === 0 ? '🏆' : '#' + (index + 1)}</span>
                <div class="leaderboard-avatar" style="background: ${contact.color}">${contact.name[0]}</div>
                <span class="leaderboard-name">${contact.name}</span>
                <span class="leaderboard-count">(${contact.count.toLocaleString()})</span>
            </div>
        `).join('');
    }

    animate(currentTime = 0) {
        const deltaTime = currentTime - this.lastFrameTime;
        this.lastFrameTime = currentTime;

        // Update time if playing
        if (this.isPlaying && deltaTime > 0) {
            const timeIncrement = (deltaTime / 1000) * this.speed * 2; // 2% per second at 1x speed
            this.time += timeIncrement;

            if (this.time >= 100) {
                if (this.autoReplayCheckbox.checked) {
                    this.time = 0;
                    this.particles = [];
                } else {
                    this.time = 100;
                    this.isPlaying = false;
                    this.playPauseBtn.innerHTML = '&#9654;';
                }
            }

            this.timeline.value = this.time;

            // Update leaderboard less frequently for performance
            if (Math.floor(currentTime / 100) !== Math.floor((currentTime - deltaTime) / 100)) {
                this.updateLeaderboard();
            }
        }

        this.spawnParticles(deltaTime);
        this.updateParticles();
        this.render();

        requestAnimationFrame((t) => this.animate(t));
    }
}

// Initialize visualization
const viz = new FireworksVisualization();
