// ---------------------- Canvas Setup -------------------------
const canvas = document.querySelector("canvas");
const c = canvas.getContext("2d");

canvas.width = innerWidth - 200;
canvas.height = innerHeight - 200;
const gravity = 0.5;

// ---------------------- Ground -------------------------------
const ground = {
    x: 0,
    y: canvas.height - 120,
    width: canvas.width,
    height: 120,
    color: "#4CAF50",
};

function drawGround() {
    c.fillStyle = ground.color;
    c.fillRect(ground.x, ground.y, ground.width, ground.height);
}

// ---------------------- Background ---------------------------
const background = new Image();
background.src = "8666420.jpg";
let bgLoaded = false;
background.onload = () => (bgLoaded = true);

function drawBackground() {
    if (bgLoaded) c.drawImage(background, 0, 0, canvas.width, canvas.height);
}

// ---------------------- Trigger Areas (3 total) ---------------
const triggerAreas = [
    { x: 300, y: ground.y - 160, width: 180, height: 200, color: "rgba(255,255,0,0.2)" },
    { x: 550, y: ground.y - 160, width: 180, height: 200, color: "rgba(255,255,0,0.2)" },
    { x: 800, y: ground.y - 160, width: 180, height: 200, color: "rgba(255,255,0,0.2)" }
];

function drawTriggerAreas() {
    triggerAreas.forEach(area => {
        c.fillStyle = area.color;
        c.fillRect(area.x, area.y, area.width, area.height);
        c.strokeStyle = "yellow";
        c.lineWidth = 2;
        c.strokeRect(area.x, area.y, area.width, area.height);
    });
}

// ---------------------- Character ----------------------------
class Character {
    constructor(imageSrc) {
        this.position = { x: 100, y: 100 };
        this.speed = { x: 0, y: 0 };
        this.width = 96;
        this.height = 96;
        this.image = new Image();
        this.image.src = imageSrc;
        this.rows = 4;
        this.cols = 4;
        this.currentFrame = 0;
        this.currentRow = 0;
        this.frameHold = 10;
        this.frameElapsed = 0;
        this.isLoaded = false;
        this.facing = "right";
        this.isJumping = false;

        this.image.onload = () => {
            this.isLoaded = true;
            this.frameWidth = this.image.width / this.cols;
            this.frameHeight = this.image.height / this.rows;
        };
    }

    draw() {
        if (!this.isLoaded) return;
        const frameX = this.currentFrame * this.frameWidth;
        const frameY = this.currentRow * this.frameHeight;

        c.drawImage(
            this.image,
            frameX,
            frameY,
            this.frameWidth,
            this.frameHeight,
            this.position.x,
            this.position.y,
            this.width,
            this.height
        );
    }

    update() {
        this.updateDirection();
        this.draw();

        this.position.x += this.speed.x;
        this.position.y += this.speed.y;

        // Gravity
        if (this.position.y + this.height >= ground.y) {
            this.speed.y = 0;
            this.position.y = ground.y - this.height;
            this.isJumping = false;
        } else {
            this.speed.y += gravity;
            this.isJumping = true;
        }

        // Animation frame update
        this.frameElapsed++;
        if (this.frameElapsed % this.frameHold === 0) {
            this.currentFrame = (this.currentFrame + 1) % this.cols;
        }
    }

    updateDirection() {
        if (this.speed.x < 0) this.facing = "left";
        else if (this.speed.x > 0) this.facing = "right";

        if (this.isJumping) this.currentRow = 3;
        else if (this.speed.x < 0) this.currentRow = 1;
        else if (this.speed.x > 0) this.currentRow = 2;
        else this.currentRow = 0;
    }
}

// ---------------------- Item (Sensors) ------------------------
class Item {
    constructor(x, y, color, name) {
        this.position = { x, y };
        this.size = { width: 30, height: 30 };
        this.velocity = { x: 0, y: 0 };
        this.color = color;
        this.name = name;
        this.pickedUp = false;
    }

    draw() {
        if (!this.pickedUp) {
            c.fillStyle = this.color;
            c.fillRect(this.position.x, this.position.y, this.size.width, this.size.height);
            c.fillStyle = "white";
            c.font = "10px Arial";
            c.fillText(this.name[0], this.position.x + 10, this.position.y + 20);
        }
    }

    update() {
        if (!this.pickedUp) {
            this.draw();
            this.position.y += this.velocity.y;

            if (this.position.y + this.size.height >= ground.y) {
                this.velocity.y = 0;
                this.position.y = ground.y - this.size.height;
            } else {
                this.velocity.y += gravity;
            }
        }
    }

    checkPickup(character) {
        return (
            character.position.x < this.position.x + this.size.width &&
            character.position.x + character.width > this.position.x &&
            character.position.y < this.position.y + this.size.height &&
            character.position.y + character.height > this.position.y
        );
    }
}

// ---------------------- Water Level Bars (3 total) ------------
class WaterLevel {
    constructor(x, y) {
        this.position = { x, y };
        this.size = { width: 50, height: 200 };
        this.color = "blue";
        this.initialHeight = this.size.height;
        this.decreaseRate = 0.2;
    }

    draw() {
        c.fillStyle = this.color;
        c.fillRect(this.position.x, this.position.y, this.size.width, this.size.height);
    }

    update(active) {
        if (active) {
            if (this.size.height < this.initialHeight)
                this.size.height += 0.3;
        } else {
            this.size.height = Math.max(0, this.size.height - this.decreaseRate);
        }
        this.draw();
    }
}

const waterLevels = triggerAreas.map(
    (area) => new WaterLevel(area.x + area.width + 20, area.y - 50)
);

// ---------------------- Inventory -----------------------------
class Inventory {
    constructor() {
        this.items = [];
    }

    addItem(item) {
        if (!item.pickedUp) {
            item.pickedUp = true;
            this.items.push(item);
        }
    }

    hasItem(name) {
        return this.items.some(item => item.name === name);
    }

    dropItem(character) {
        if (this.items.length > 0) {
            const dropped = this.items.pop();
            dropped.pickedUp = false;
            dropped.position.x = character.position.x + character.width / 2 - dropped.size.width / 2;
            dropped.position.y = ground.y - dropped.size.height;
            dropped.velocity.y = 0;
            return dropped;
        }
        return null;
    }

    drawInventory() {
        const padding = 10;
        c.fillStyle = "rgba(0,0,0,0.5)";
        c.fillRect(padding, padding, 150, 80);
        c.fillStyle = "white";
        c.font = "14px Arial";
        c.fillText("Inventory:", 20, 30);
        this.items.forEach((item, i) => {
            c.fillText(`• ${item.name}`, 20, 45 + i * 15);
        });
    }
}

// ---------------------- Game Setup ----------------------------
const character = new Character("george.png");
const sensors = [
    new Item(200, 0, "red", "Moisture sensor"),
    new Item(260, 0, "red", "Moisture sensor"),
    new Item(320, 0, "red", "Moisture sensor")
];
const worldItems = [...sensors];
const inventory = new Inventory();

// ---------------------- Controls ------------------------------
const keys = { right: false, left: false, up: false };

addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    switch (key) {
        case "d": keys.right = true; break;
        case "a": keys.left = true; break;
        case "w":
            if (character.speed.y === 0) character.speed.y = -10;
            break;
        case "enter":
            worldItems.forEach((item, index) => {
                if (item.checkPickup(character)) {
                    inventory.addItem(item);
                    worldItems.splice(index, 1);
                }
            });
            break;
        case "l":
            const dropped = inventory.dropItem(character);
            if (dropped) {
                worldItems.push(dropped);
                console.log("Dropped:", dropped.name);
            }
            break;
    }
});

addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (key === "d") keys.right = false;
    if (key === "a") keys.left = false;
});

// ---------------------- Game Loop -----------------------------
let stableTimer = 0;
let gameCompleted = false;

function animate() {
    requestAnimationFrame(animate);
    c.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();
    drawGround();
    drawTriggerAreas();

    // Movement
    character.speed.x = keys.right ? 2 : keys.left ? -2 : 0;
    character.update();

    // Items
    worldItems.forEach(item => item.update());

    // Water Level Logic
    let allStable = true;
    triggerAreas.forEach((area, i) => {
        let sensorInArea = worldItems.some(item =>
            item.name === "Moisture sensor" &&
            item.position.x < area.x + area.width &&
            item.position.x + item.size.width > area.x &&
            item.position.y < area.y + area.height &&
            item.position.y + item.size.height > area.y
        );

        waterLevels[i].update(sensorInArea);
        if (waterLevels[i].size.height < waterLevels[i].initialHeight - 5)
            allStable = false;
    });

    if (allStable && !gameCompleted) {
        stableTimer += 1 / 60;
        if (stableTimer >= 5) {
            gameCompleted = true;
            alert("✅ All 3 water levels maintained! Level completed.");
        }
    } else if (!allStable) {
        stableTimer = 0;
    }

    inventory.drawInventory();
}

animate();
