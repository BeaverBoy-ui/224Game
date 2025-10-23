const canvas = document.querySelector("canvas");
const c = canvas.getContext("2d");

// ---------------- Canvas Setup ----------------
canvas.width = innerWidth - 200;
canvas.height = innerHeight - 200;
const gravity = 0.5;
let message = "";
let triggerActive = true;

// ---------------- Background ------------------
const background = new Image();
background.src = "8666420.jpg";
let bgLoaded = false;
background.onload = () => (bgLoaded = true);

function drawBackground() {
    if (bgLoaded) c.drawImage(background, 0, 0, canvas.width, canvas.height);
    else {
        c.fillStyle = "#d0f0c0";
        c.fillRect(0, 0, canvas.width, canvas.height);
    }
}

// ---------------- Ground & Trigger ------------
const ground = { x: 0, y: canvas.height - 160, width: canvas.width, height: 160, color: "green" };
const triggerArea = {
    x: 500,
    y: 200,
    width: 500,
    height: 200,
    color: "grey",
    frozen: false,
    shrink: false
};

function drawGround() {
    c.fillStyle = ground.color;
    c.fillRect(ground.x, ground.y, ground.width, ground.height);
}

function drawTriggerArea() {
    c.fillStyle = triggerArea.color;
    c.fillRect(triggerArea.x, triggerArea.y, triggerArea.width, triggerArea.height);
}

function isInTriggerArea(character, area) {
    return (
        character.position.x < area.x + area.width &&
        character.position.x + character.width > area.x &&
        character.position.y < area.y + area.height &&
        character.position.y + character.height > area.y
    );
}

// ---------------- Disease --------------------
class Disease {
    constructor() {
        this.size = { width: 30, height: 30 };
        this.type = Math.random() < 0.5 ? "Fungal" : "Bacterial";
        this.randomizePosition();
        this.revealed = false; // ✅ Hidden until scanned
    }

    randomizePosition() {
        this.position = {
            x: Math.random() * (triggerArea.width - this.size.width) + triggerArea.x,
            y: Math.random() * (triggerArea.height - this.size.height) + triggerArea.y,
        };
    }

    draw() {
        if (!this.revealed) return;
        c.fillStyle = this.type === "Fungal" ? "purple" : "pink";
        c.fillRect(this.position.x, this.position.y, this.size.width, this.size.height);
    }
}

// ---------------- Character ------------------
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
        this.position.x += this.speed.x;
        this.position.y += this.speed.y;

        if (this.position.y + this.height >= ground.y) {
            this.speed.y = 0;
            this.position.y = ground.y - this.height;
            this.isJumping = false;
        } else {
            this.speed.y += gravity;
            this.isJumping = true;
        }

        this.frameElapsed++;
        if (this.frameElapsed % this.frameHold === 0) {
            this.currentFrame = (this.currentFrame + 1) % this.cols;
        }

        this.draw();
        this.updateDirection();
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

// ---------------- Item -----------------------
class Item {
    constructor(x, y, name, color, description) {
        this.position = { x, y };
        this.velocity = { y: 0 };
        this.size = { width: 30, height: 30 };
        this.color = color;
        this.name = name;
        this.description = description;
        this.pickedUp = false;
        this.bounceOffset = Math.random() * Math.PI * 2;
    }

    draw(character) {
        if (!this.pickedUp) {
            c.fillStyle = this.color;
            c.fillRect(this.position.x, this.position.y, this.size.width, this.size.height);

            const dx = (character.position.x + character.width / 2) - (this.position.x + this.size.width / 2);
            const dy = (character.position.y + character.height / 2) - (this.position.y + this.size.height / 2);
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 100) {
                const bounce = Math.sin(Date.now() / 300 + this.bounceOffset) * 5;
                c.font = "16px Comic Sans MS";
                c.fillStyle = "white";
                c.textAlign = "center";
                c.fillText(
                    this.description,
                    this.position.x + this.size.width / 2,
                    this.position.y - 10 + bounce
                );
                c.textAlign = "left";
            }
        }
    }

    update(character) {
        if (!this.pickedUp) {
            this.velocity.y += gravity;
            this.position.y += this.velocity.y;

            if (this.position.y + this.size.height >= ground.y) {
                this.position.y = ground.y - this.size.height;
                this.velocity.y = 0;
            }
        }
        this.draw(character);
    }

    checkPickup(character) {
        if (
            character.position.x < this.position.x + this.size.width &&
            character.position.x + character.width > this.position.x &&
            character.position.y < this.position.y + this.size.height &&
            character.position.y + character.height > this.position.y
        ) {
            c.font = "16px Arial";
            c.fillStyle = "yellow";
            c.fillText(`Press Enter to pick up ${this.name}`, 10, 20);
            return true;
        }
        return false;
    }
}

// ---------------- Inventory ------------------
class Inventory {
    constructor() {
        this.items = [];
    }

    addItem(item) {
        if (!item.pickedUp && !this.items.includes(item)) {
            item.pickedUp = true;
            this.items.push(item);
        }
    }

    dropItem(character) {
        if (this.items.length > 0) {
            const item = this.items.pop();
            item.pickedUp = false;
            item.position.x = character.position.x + 50;
            item.position.y = character.position.y;
            return item;
        }
        return null;
    }

    draw() {
        const pad = 10, w = 150, h = 70;
        c.fillStyle = "rgba(0,0,0,0.5)";
        c.fillRect(pad, pad, w, h);
        c.fillStyle = "white";
        c.font = "14px Arial";
        c.fillText("Inventory:", pad + 10, pad + 20);
        this.items.forEach((i, idx) => c.fillText(`• ${i.name}`, pad + 10, pad + 35 + idx * 15));
    }

    hasItem(name) {
        return this.items.some(i => i.name === name);
    }
}

// ---------------- Game Objects ----------------
const character = new Character("george.png");
const testKit = new Item(300, 200, "Test Kit", "orange", "Identifies crop diseases");
const fungalSpray = new Item(400, 200, "Fungal Spray", "purple", "Cures fungal infections");
const bacterialSpray = new Item(500, 200, "Bacterial Spray", "pink", "Cures bacterial infections");
const inventory = new Inventory();
const disease = new Disease();

// ---------------- Controls --------------------
const keys = { right: false, left: false, up: false };

addEventListener("keydown", ({ keyCode }) => {
    switch (keyCode) {
        case 68: keys.right = true; break;
        case 65: keys.left = true; break;
        case 87: keys.up = true; break;

        case 13: // Enter - pickup
            if (testKit.checkPickup(character)) inventory.addItem(testKit);
            if (fungalSpray.checkPickup(character)) inventory.addItem(fungalSpray);
            if (bacterialSpray.checkPickup(character)) inventory.addItem(bacterialSpray);
            break;

        case 76: // L - drop item
            if (isInTriggerArea(character, triggerArea)) inventory.dropItem(character);
            break;

        case 84: // T - use Test Kit
            if (isInTriggerArea(character, triggerArea) && inventory.hasItem("Test Kit")) {
                disease.revealed = true;
                message = "🔬 Disease identified!";
            } else if (!inventory.hasItem("Test Kit")) {
                message = "You need the Test Kit!";
            }
            break;

        case 70: // F - use Fungal Spray
            if (isInTriggerArea(character, triggerArea) && inventory.hasItem("Fungal Spray")) {
                if (disease.type === "Fungal") {
                    message = "✅ Fungal infection cured!";
                    triggerArea.color = "green";
                    triggerArea.frozen = true;
                    triggerArea.shrink = false;
                } else {
                    message = "❌ Wrong spray!";
                    triggerArea.color = "red";
                    triggerArea.shrink = true;
                    if (triggerArea.height > 60) {
                        triggerArea.y += 30;
                        triggerArea.height -= 30;
                    }
                }
            }
            break;

        case 66: // B - use Bacterial Spray
            if (isInTriggerArea(character, triggerArea) && inventory.hasItem("Bacterial Spray")) {
                if (disease.type === "Bacterial") {
                    message = "✅ Bacterial infection cured!";
                    triggerArea.color = "green";
                    triggerArea.frozen = true;
                    triggerArea.shrink = false;
                } else {
                    message = "❌ Wrong spray!";
                    triggerArea.color = "red";
                    triggerArea.shrink = true;
                    if (triggerArea.height > 60) {
                        triggerArea.y += 30;
                        triggerArea.height -= 30;
                    }
                }
            }
            break;
    }
});

addEventListener("keyup", ({ keyCode }) => {
    if (keyCode === 68) keys.right = false;
    if (keyCode === 65) keys.left = false;
    if (keyCode === 87) keys.up = false;
});

// ---------------- Game Loop -------------------
function animate() {
    requestAnimationFrame(animate);
    drawBackground();
    drawGround();
    drawTriggerArea();

    character.speed.x = keys.right ? 2 : keys.left ? -2 : 0;
    if (keys.up && character.speed.y === 0) character.speed.y = -10;

    character.update();
    testKit.update(character);
    fungalSpray.update(character);
    bacterialSpray.update(character);
    disease.draw();

    // UI messages
    if (isInTriggerArea(character, triggerArea)) {
        c.font = "16px Arial";
        c.fillStyle = "black";
        c.fillText("Press F or B to spray | Press T to scan", triggerArea.x + 10, triggerArea.y - 10);
    }

    if (message) {
        c.font = "18px Arial";
        c.fillStyle = message.includes("✅") ? "green" : "red";
        c.fillText(message, triggerArea.x + 10, triggerArea.y - 40);
    }

    inventory.draw();
}

animate();
