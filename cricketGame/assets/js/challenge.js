// Game state
let gameState = {
    totalScore: 0,
    ballCount: 0,
    overCount: 0,
    isGameActive: true,
    ballInMotion: false,
    wicketsDown: 0,
    lastShot: '-',
    ballHit: false,
    battingAttempted: false,
    hitDirection: 0,
    hitPower: 0,
    hitStartTime: null,
    hitStartX: 0,
    hitStartY: 0,
    batSwinging: false,
    batSwingStartTime: null
};

// Game elements
let bowlButton;
let speedSlider;
let directionSlider;
let ball;
let batsman;
let bowler;
let batButton;
let bat;

function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function updateScoreboard() {
    document.getElementById('totalScore').textContent = gameState.totalScore;
    document.getElementById('ballCount').textContent = gameState.ballCount;
    document.getElementById('overCount').textContent = gameState.overCount;
    document.getElementById('lastShot').textContent = gameState.lastShot;
}

function updateSliderDisplays() {
    document.getElementById('speedDisplay').textContent = speedSlider.value;
    let direction = parseInt(directionSlider.value);
    let sideText = '';
    if (direction < -100) {
        sideText = ' (Off-Side)';
    } else if (direction > 100) {
        sideText = ' (On-Side/Leg-Side)';
    } else {
        sideText = ' (Middle Stump)';
    }
    document.getElementById('directionDisplay').textContent = direction + sideText;
    
    // Move bowler up/down based on direction
    updateBowlerPosition();
}

function updateBowlerPosition() {
    let direction = parseInt(directionSlider.value);
    // Base position: 450px top, move up/down based on direction
    // Direction range: -500 to +500
    // Move bowler vertically: -500 = top of pitch, +500 = bottom of pitch
    let baseTop = 450;
    let verticalOffset = direction * 0.2; // Scale factor to control movement range
    
    // Limit vertical movement to stay within reasonable bounds
    let newTop = Math.max(350, Math.min(550, baseTop + verticalOffset));
    bowler.style.top = newTop + 'px';
}

function resetBallPosition() {
    ball.style.left = parseInt(bowler.style.left);
    // Reset ball position relative to current bowler position
    let bowlerTop = parseInt(bowler.style.top);
    ball.style.top = (bowlerTop + 20) + 'px';
}

function createBallTrail(x, y) {
    let trail = document.createElement('div');
    trail.className = 'ball-trail';
    trail.style.left = x + 'px';
    trail.style.top = y + 'px';
    document.body.appendChild(trail);
    
    setTimeout(() => {
        if (trail.parentNode) {
            trail.parentNode.removeChild(trail);
        }
    }, 1000);
}

function createHitEffect(x, y) {
    let effect = document.createElement('div');
    effect.className = 'hit-effect';
    effect.style.left = (x - 15) + 'px';
    effect.style.top = (y - 15) + 'px';
    document.body.appendChild(effect);
    
    setTimeout(() => {
        if (effect.parentNode) {
            effect.parentNode.removeChild(effect);
        }
    }, 500);
}

function createOutEffect() {
    let effect = document.createElement('div');
    effect.className = 'out-effect';
    effect.textContent = 'OUT!';
    effect.style.left = '600px';
    effect.style.top = '350px';
    document.body.appendChild(effect);
    
    setTimeout(() => {
        if (effect.parentNode) {
            effect.parentNode.removeChild(effect);
        }
    }, 2000);
}

function bowlBall() {
    if (gameState.ballInMotion || !gameState.isGameActive) return;
    
    gameState.ballInMotion = true;
    bowlButton.disabled = true;
    
    // Add bowling animation
    bowler.classList.add('bowling-action');
    setTimeout(() => bowler.classList.remove('bowling-action'), 300);
    
    // Get bowling parameters
    let speed = parseInt(speedSlider.value);
    let direction = parseInt(directionSlider.value);
    
    // Show ball and start animation
    ball.style.display = 'block';
    
    // Get bowler's current position for ball start point
    let bowlerTop = parseInt(bowler.style.top);
    let startX = 180; // X position relative to bowler
    let startY = bowlerTop + 20; // Start from bowler's hand level
    
    // Calculate target based on direction and bowler position
    let targetX = 680; // Scale direction for realistic ball movement
    let targetY = bowlerTop + 20; // Batsman level
    
    animateBall(startX, startY, targetX, targetY, speed, direction);
}

function animateBall(startX, startY, targetX, targetY, speed, direction) {
    let startTime = Date.now();
    let duration = 2000 / speed; // Faster speed = shorter duration
    
    let ballAnimation = setInterval(() => {
        let elapsed = Date.now() - startTime;
        let progress = elapsed / duration;
        
        if (progress >= 1) {
            clearInterval(ballAnimation);
            progress = 1;
        }
        
        // Calculate current position - straight line trajectory
        let currentX = startX + (targetX - startX) * progress;
        let currentY = startY + (targetY - startY) * progress;
        
        // If ball hasn't been hit, continue normal trajectory
        if (!gameState.ballHit) {
            ball.style.left = currentX + 'px';
            ball.style.top = currentY + 'px';
            
            // Create trail effect
            if (Math.random() < 0.3) {
                createBallTrail(currentX, currentY);
            }
            
            // Check for collision when ball is in batting zone and bat is swinging
            if (currentX >= 600 && currentX <= 720 && gameState.batSwinging) {
                let collision = checkBatBallCollision(currentX, currentY);
                if (collision.hit) {
                    handleBallHit(currentX, currentY, speed, direction, collision);
                    clearInterval(ballAnimation);
                    return;
                }
            }
        }
        
        // If ball reaches the end without being hit
        if (progress >= 1 && !gameState.ballHit) {
            finishDelivery();
        }
    }, 16); // ~60 FPS
}

function checkBatBallCollision(ballX, ballY) {
    const ballRect = {
        left: ballX - 10,
        right: ballX + 10,
        top: ballY - 10,
        bottom: ballY + 10
    };
    
    const batRect = bat.getBoundingClientRect();
    const gameArea = document.querySelector('.game-area').getBoundingClientRect();
    
    // Convert bat position to game coordinates
    const batGameRect = {
        left: batRect.left - gameArea.left,
        right: batRect.right - gameArea.left,
        top: batRect.top - gameArea.top,
        bottom: batRect.bottom - gameArea.top
    };
    
    // Check if ball and bat rectangles overlap
    const hit = !(
        ballRect.right < batGameRect.left ||
        ballRect.left > batGameRect.right ||
        ballRect.bottom < batGameRect.top ||
        ballRect.top > batGameRect.bottom
    );
    
    // Calculate hit quality based on timing and position
    let hitQuality = 0;
    if (hit && gameState.batSwingStartTime) {
        let swingDuration = Date.now() - gameState.batSwingStartTime;
        // Best timing is around 150ms into the swing
        let timingScore = Math.max(0, 1 - Math.abs(swingDuration - 150) / 150);
        hitQuality = timingScore;
    }
    
    return { hit, hitQuality };
}

function handleBallHit(ballX, ballY, bowlSpeed, bowlDirection, collision) {
    gameState.ballHit = true;
    gameState.lastShot = "Hit!";
    
    // Calculate hit power based on collision quality and bowl speed
    let hitPower = collision.hitQuality * (bowlSpeed / 10) * getRandomInt(80, 120) / 100;
    
    // Calculate hit direction based on bat angle and bowl direction
    let hitAngle = calculateHitAngle(bowlDirection, collision.hitQuality);
    
    // Calculate new ball position
    let hitDistance = hitPower * 200; // Scale hit distance
    let newX = ballX + Math.cos(hitAngle) * hitDistance;
    let newY = ballY + Math.sin(hitAngle) * hitDistance;
    
    // Ensure ball stays within reasonable bounds
    newX = Math.max(50, Math.min(950, newX));
    newY = Math.max(100, Math.min(600, newY));
    
    // Animate ball to new position
    animateHitBall(ballX, ballY, newX, newY, hitPower);
    
    // Calculate runs based on hit quality and distance
    let runs = calculateRunsFromHit(hitPower, hitDistance);
    gameState.totalScore += runs;
    gameState.lastShot = runs + " run" + (runs !== 1 ? "s" : "");
    
    // Create hit effect
    createHitEffect(ballX, ballY);
}

function calculateHitAngle(bowlDirection, hitQuality) {
    // Base angle - slightly forward
    let baseAngle = -Math.PI / 6; // -30 degrees (upward and forward)
    
    // Add variation based on bowl direction
    let directionInfluence = (bowlDirection / 500) * (Math.PI / 4); // ±45 degrees max
    
    // Add some randomness based on hit quality
    let randomFactor = (Math.random() - 0.5) * (Math.PI / 8) * (1 - hitQuality);
    
    return baseAngle + directionInfluence + randomFactor;
}

function animateHitBall(startX, startY, endX, endY, power) {
    let startTime = Date.now();
    let duration = 1000 + (power * 500); // Longer animation for more powerful hits
    
    let hitAnimation = setInterval(() => {
        let elapsed = Date.now() - startTime;
        let progress = elapsed / duration;
        
        if (progress >= 1) {
            clearInterval(hitAnimation);
            progress = 1;
            // Finish delivery after hit animation completes
            setTimeout(() => finishDelivery(), 500);
            return;
        }
        
        // Calculate current position with arc trajectory
        let currentX = startX + (endX - startX) * progress;
        let currentY = startY + (endY - startY) * progress;
        
        // Add arc effect (ball goes up then down)
        let arcHeight = power * 50;
        let arcOffset = Math.sin(progress * Math.PI) * arcHeight;
        currentY -= arcOffset;
        
        ball.style.left = currentX + 'px';
        ball.style.top = currentY + 'px';
        
        // Create trail effect
        if (Math.random() < 0.4) {
            createBallTrail(currentX, currentY);
        }
    }, 16);
}

function calculateRunsFromHit(hitPower, hitDistance) {
    if (hitPower < 0.2) return 0; // Weak hit, no runs
    if (hitPower < 0.4) return 1;
    if (hitPower < 0.6) return 2;
    if (hitPower < 0.8) return 3;
    if (hitDistance > 300) return 6; // Six!
    return 4;
}

function finishDelivery() {
    gameState.ballCount++;
    gameState.ballInMotion = false;
    bowlButton.disabled = false;
    
    // Reset hit-related state
    gameState.ballHit = false;
    gameState.battingAttempted = false;
    gameState.hitDirection = 0;
    gameState.hitPower = 0;
    gameState.hitStartTime = null;
    gameState.hitStartX = 0;
    gameState.hitStartY = 0;
    gameState.batSwinging = false;
    gameState.batSwingStartTime = null;
    
    ball.style.left = '180px';
    
    // Check for over completion
    if (gameState.ballCount >= 6) {
        gameState.ballCount = 0;
        gameState.overCount++;
    }
    
    updateScoreboard();
    resetBallPosition();
}

function calculateHitDirection(bowlDirection, runs) {
    // Calculate the angle for the hit ball based on where it was bowled and how well it was hit
    if (runs === 0) {
        return Math.PI; // 180 degrees
    } else if (runs <= 2) {
        let baseAngle = Math.PI * 0.75; // 135 degrees
        let directionInfluence = (bowlDirection / 500) * (Math.PI * 0.25);
        return baseAngle + directionInfluence;
    } else if (runs <= 4) {
        let baseAngle = Math.PI * 0.5; // 90 degrees
        let directionInfluence = (bowlDirection / 500) * (Math.PI * 0.4);
        return baseAngle + directionInfluence;
    } else {
        let baseAngle = Math.PI * 0.25; // 45 degrees
        let directionInfluence = (bowlDirection / 500) * (Math.PI * 0.3);
        return baseAngle + directionInfluence;
    }
}

function calculateHitPower(runs, hitProbability) {
    let basePower = runs / 6;
    let probabilityBonus = hitProbability * 0.3;
    return Math.min(basePower + probabilityBonus, 1.2);
}

function newGame() {
    gameState.totalScore = 0;
    gameState.ballCount = 0;
    gameState.overCount = 0;
    gameState.isGameActive = true;
    gameState.ballInMotion = false;
    gameState.wicketsDown = 0;
    gameState.lastShot = '-';
    gameState.ballHit = false;
    gameState.battingAttempted = false;
    gameState.hitDirection = 0;
    gameState.hitPower = 0;
    gameState.hitStartTime = null;
    gameState.hitStartX = 0;
    gameState.hitStartY = 0;
    gameState.batSwinging = false;
    gameState.batSwingStartTime = null;
    
    bowlButton.disabled = false;
    
    // Reset bowler position and ball
    updateBowlerPosition();
    resetBallPosition();
    updateScoreboard();
}

function isBallNearBat() {
    const ballRect = ball.getBoundingClientRect();
    const batRect = bat.getBoundingClientRect();
    return !(
        ballRect.right < batRect.left || ballRect.left > batRect.right || ballRect.bottom < batRect.top || ballRect.top > batRect.bottom
    );
}

function attemptBatting(ballX, ballY, speed, direction) {
    gameState.battingAttempted = true;
    return { isHit: false };
}

function calculateHitProbability(speed, direction) {
}

function calculateRuns(speed, direction, hitProbability) {
}

function checkWicket(ballX, ballY, direction) {
}

// Event listeners and initialization
document.addEventListener('DOMContentLoaded', function() {
    // Get game elements
    bowlButton = document.getElementById('bowlButton');
    speedSlider = document.getElementById('bowlingSpeed');
    directionSlider = document.getElementById('bowlingDirection');
    ball = document.getElementById('cricketBall');
    batsman = document.getElementById('batsman');
    bowler = document.getElementById('bowler');
    batButton = document.getElementById('batButton');
    bat = document.getElementById('bat');
    
    // Add event listeners
    bowlButton.addEventListener('click', bowlBall);
    speedSlider.addEventListener('input', updateSliderDisplays);
    directionSlider.addEventListener('input', updateSliderDisplays);
    batButton.addEventListener('click', swingBat);
    
    // Initialize game
    updateScoreboard();
    updateSliderDisplays();
    resetBallPosition();
    
    // Set initial bowler position
    updateBowlerPosition();
});

function swingBat() {
    if (gameState.batSwinging) return;
    
    gameState.batSwinging = true;
    gameState.batSwingStartTime = Date.now();
    
    bat.classList.add('swinging');
    
    setTimeout(() => {
        bat.classList.remove('swinging');
        gameState.batSwinging = false;
        gameState.batSwingStartTime = null;
    }, 300);
}