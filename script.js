const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const modal = document.getElementById("modal");
const playerImage = new Image();
playerImage.src = "blue.png";
const keys = {};
let player;
let balls = [];
let arena;
let running = false;
let extremeMode = false;
let elapsed = 0;
let lastSpawn = 0;
let lastTime = 0;
let animationId;
function resizeCanvas() {
    const oldWidth = canvas.width;
    const oldHeight = canvas.height;

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    if (arena && player) {
        const scaleX = canvas.width / oldWidth;
        const scaleY = canvas.height / oldHeight;

        player.x *= scaleX;
        player.y *= scaleY;

        arena.x *= scaleX;
        arena.y *= scaleY;
        arena.width *= scaleX;
        arena.height *= scaleY;

        for (let ball of balls) {
            ball.x *= scaleX;
            ball.y *= scaleY;
        }

        movePlayer(0);
        moveBalls(0);
    } else {
        reset();
    }

    draw();
}

document.addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;

    if (e.key.startsWith("Arrow")) {
        e.preventDefault();
    }
});

document.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    Object.keys(keys).forEach(key => keys[key] = false);
});

function reset() {
    arena = {
        x: 10,
        y: 10,
        width: canvas.width - 20,
        height: canvas.height - 20
    };

    player = {
        x: canvas.width / 2 - 25,
        y: canvas.height / 2 - 25,
        size: 50,
        speed: 300
    };

    balls = [];
    elapsed = 0;
    lastSpawn = 0;
}

function addBall() {
    let x;
    let y;
    let radius = 10;

    for (let attempt = 0; attempt < 100; attempt++) {
        x = arena.x + radius +
            Math.random() * (arena.width - radius * 2);

        y = arena.y + radius +
            Math.random() * (arena.height - radius * 2);

        if (
            Math.hypot(
                x - player.x - player.size / 2,
                y - player.y - player.size / 2
            ) > 65
        ) {
            let angle = Math.random() * Math.PI * 2;
            let speed = 150 + Math.random() * 70 + elapsed * 1.5;

            if (extremeMode) {
                speed *= 1.5;
            }

            balls.push({
                x: x,
                y: y,
                radius: radius,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed
            });

            return;
        }
    }
}

function startGame(extreme = false) {
    cancelAnimationFrame(animationId);

    extremeMode = extreme;

    modal.classList.add("hidden");

    reset();

    let startingBalls = extremeMode ? 6 : 3;

    for (let i = 0; i < startingBalls; i++) {
        addBall();
    }

    running = true;
    lastTime = performance.now();

    document.getElementById("score").textContent = "0.0";
    document.getElementById("message").textContent = "";
    document.getElementById("start").textContent = "Normal Mode";
    animationId = requestAnimationFrame(gameLoop);
}

function movePlayer(dt) {
    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy--;
    if (keys["s"] || keys["arrowdown"]) dy++;
    if (keys["a"] || keys["arrowleft"]) dx--;
    if (keys["d"] || keys["arrowright"]) dx++;

    if (dx !== 0 && dy !== 0) {
        dx /= Math.sqrt(2);
        dy /= Math.sqrt(2);
    }

    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;

    player.x = Math.max(
        arena.x,
        Math.min(player.x, arena.x + arena.width - player.size)
    );

    player.y = Math.max(
        arena.y,
        Math.min(player.y, arena.y + arena.height - player.size)
    );
}

function shrinkArena(dt) {
    const minWidth = Math.min(180, canvas.width - 20);
    const minHeight = Math.min(140, canvas.height - 20);

    let multiplier = extremeMode ? 2 : 1;

    arena.width = Math.max(
        minWidth,
        arena.width - 14 * dt * multiplier
    );

    arena.height = Math.max(
        minHeight,
        arena.height - 8 * dt * multiplier
    );

    arena.x = (canvas.width - arena.width) / 2;
    arena.y = (canvas.height - arena.height) / 2;
}

function moveBalls(dt) {
    for (let ball of balls) {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.x - ball.radius < arena.x) {
            ball.x = arena.x + ball.radius;
            ball.vx = Math.abs(ball.vx);
        }

        if (ball.x + ball.radius > arena.x + arena.width) {
            ball.x = arena.x + arena.width - ball.radius;
            ball.vx = -Math.abs(ball.vx);
        }

        if (ball.y - ball.radius < arena.y) {
            ball.y = arena.y + ball.radius;
            ball.vy = Math.abs(ball.vy);
        }

        if (ball.y + ball.radius > arena.y + arena.height) {
            ball.y = arena.y + arena.height - ball.radius;
            ball.vy = -Math.abs(ball.vy);
        }
    }
}

function checkCollision() {
    for (let ball of balls) {
        let closestX = Math.max(
            player.x,
            Math.min(ball.x, player.x + player.size)
        );

        let closestY = Math.max(
            player.y,
            Math.min(ball.y, player.y + player.size)
        );

        let dx = ball.x - closestX;
        let dy = ball.y - closestY;

        if (dx * dx + dy * dy <= ball.radius * ball.radius) {
            endGame();
            return;
        }
    }
}

function draw() {
    ctx.fillStyle = "#ddd8ce";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(arena.x, arena.y, arena.width, arena.height);

    ctx.strokeStyle = "#292929";
    ctx.lineWidth = 2;
    ctx.strokeRect(arena.x, arena.y, arena.width, arena.height);

    if (playerImage.complete && playerImage.naturalWidth > 0) {
        ctx.drawImage(
            playerImage,
            player.x,
            player.y,
            player.size,
            player.size
        );
    } else {
        ctx.fillStyle = "#3575c4";
        ctx.fillRect(player.x, player.y, player.size, player.size);
    }

    ctx.fillStyle = "#d94b4b";

    for (let ball of balls) {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

function endGame() {
    running = false;

    document.getElementById("message").textContent =
        "Game over! You survived " + elapsed.toFixed(1) + " seconds.";

    document.getElementById("start").textContent = "Normal Mode";
    }

function gameLoop(currentTime) {
    if (!running) return;

    let dt = Math.max(
        0,
        Math.min((currentTime - lastTime) / 1000, 0.05)
    );

    lastTime = currentTime;
    elapsed += dt;

    shrinkArena(dt);
    movePlayer(dt);
    moveBalls(dt);

    if (elapsed - lastSpawn >= (extremeMode ? 2 : 5)) {
        addBall();
        lastSpawn = elapsed;
    }

    checkCollision();
    draw();

    document.getElementById("score").textContent = elapsed.toFixed(1);

    if (running) {
        animationId = requestAnimationFrame(gameLoop);
    }
}

document.getElementById("start").addEventListener("click", () => {
    startGame(false);
});

document.getElementById("play").addEventListener("click", () => {
    startGame(false);
});

document.getElementById("extreme").addEventListener("click", () => {
    startGame(true);
});

document.getElementById("playExtreme").addEventListener("click", () => {
    startGame(true);
});

window.addEventListener("resize", resizeCanvas);

playerImage.onload = draw;

resizeCanvas();
