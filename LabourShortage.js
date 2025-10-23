const canvas = document.querySelector("canvas");
const c = canvas.getContext("2d");

// ---------------------- Canvas Setup -------------------------
canvas.width = innerWidth - 200;
canvas.height = innerHeight - 200;
const gravity = 0.5;

// ---------------------- Background ----------------------------
const background = new Image();
background.src = "8666420.jpg";
let bgLoaded = false;
background.onload = () => (bgLoaded = true);

function drawBackground() {
    if (bgLoaded) c.drawImage(background, 0, 0, canvas.width, canvas.height);
    else {
        c.fillStyle = "#cfe8a9";
        c.fillRect(0, 0, canvas.width, canvas.height);
    }
}

// ---------------------- Ground -------------------------------
const ground = { x: 0, y: canvas.height - 120, width: canvas.width, height: 120, color: "green" };

// ---------------------- Trigger Areas ------------------------
let triggerAreas = [
    { x: 400, y: ground.y - 170, width: 180, height: 200, color: "#c68a32", currentWidth: 180, active: true },
    { x: 800, y: ground.y - 170, width: 180, height: 200, color: "#c68a32", currentWidth: 180, active: true },
    { x: 1200, y: ground.y - 170, width: 180, height: 200, color: "#c68a32", currentWidth: 180, active: true }
];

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

        // Gravity & ground
        if (this.position.y + this.height >= ground.y) {
            this.speed.y = 0;
            this.position.y = ground.y - this.height;
        } else this.speed.y += gravity;

        // Frame animation
        this.frameElapsed++;
        if (this.frameElapsed % this.frameHold === 0)
            this.currentFrame = (this.currentFrame + 1) % this.cols;
    }

    updateDirection() {
        if (this.speed.x < 0) this.currentRow = 1;
        else if (this.speed.x > 0) this.currentRow = 2;
        else this.currentRow = 0;
    }
}

// ---------------------- Harvester ----------------
class Harvester {
    constructor(x, y) {
        this.position = { x, y };
        this.size = { width: 80, height: 40 };
        this.color = "#00bcd4";
        this.velocity = 2;
        this.harvested = 0;
        this.active = false; // only active when placed
    }

    draw() {
        c.fillStyle = this.color;
        c.fillRect(this.position.x, this.position.y, this.size.width, this.size.height);

        // Front blade
        c.fillStyle = "yellow";
        const bladeX = this.velocity > 0
            ? this.position.x + this.size.width
            : this.position.x - 10;
        c.fillRect(bladeX, this.position.y + this.size.height / 2 - 5, 10, 10);
    }

    update() {
        if (!this.active) return;

        this.position.x += this.velocity;

        // Bounce at canvas edges
        if (this.position.x + this.size.width >= canvas.width || this.position.x <= 0) {
            this.velocity *= -1;
        }

        // Harvest logic
        triggerAreas.forEach(area => {
            if (area.active && this.intersects(area)) {
                this.harvest(area);
            }
        });

        this.draw();
    }

    intersects(area) {
        return (
            this.position.x < area.x + area.currentWidth &&
            this.position.x + this.size.width > area.x &&
            this.position.y < area.y + area.height &&
            this.position.y + this.size.height > area.y
        );
    }

    harvest(area) {
        const amount = 1.2;
        this.harvested += amount;
        area.currentWidth -= amount;

        if (area.currentWidth <= 0) {
            area.currentWidth = 0;
            area.active = false;
        }
    }

    unload(character) {
        if (this.harvested > 0 && this.isNear(character)) {
            console.log(`Unloaded ${Math.floor(this.harvested)} crops!`);
            this.harvested = 0;
        }
    }

    isNear(character) {
        return (
            Math.abs(this.position.x - character.position.x) < 100 &&
            Math.abs(this.position.y - character.position.y) < 100
        );
    }
}

// ---------------------- Inventory ----------------------------
class Inventory {
    constructor() {
        this.items = [];
    }
    addItem(item) {
        if (!this.items.includes(item)) this.items.push(item);
    }
    drawInventory() {
        c.fillStyle = "rgba(0,0,0,0.5)";
        c.fillRect(10, 10, 180, 50);
        c.fillStyle = "white";
        c.font = "14px Arial";
        c.fillText("Inventory:", 20, 30);
        this.items.forEach((item, i) => c.fillText(`• ${item.name}`, 20, 45 + i * 15));
    }
}

// ---------------------- Game Objects -------------------------
const character = new Character("george.png");
const inventory = new Inventory();
const harvester = new Harvester(triggerAreas[0].x, triggerAreas[0].y + 130);

const keys = { right: false, left: false, up: false };

// ---------------------- Controls -----------------------------
addEventListener("keydown", ({ keyCode }) => {
    if (keyCode === 68) keys.right = true; // D
    if (keyCode === 65) keys.left = true;  // A
    if (keyCode === 87 && character.speed.y === 0) character.speed.y = -10; // W jump

    if (keyCode === 69) { // E: Place harvester
        if (!harvester.active && isInTriggerArea(character, triggerAreas[0])) {
            harvester.active = true;
            console.log("Harvester deployed!");
        }
    }

    if (keyCode === 85) { // U: Unload
        harvester.unload(character);
    }
});

addEventListener("keyup", ({ keyCode }) => {
    if (keyCode === 68) keys.right = false;
    if (keyCode === 65) keys.left = false;
});

// ---------------------- Utility ------------------------------
function isInTriggerArea(character, area) {
    return (
        character.position.x < area.x + area.currentWidth &&
        character.position.x + character.width > area.x &&
        character.position.y < area.y + area.height &&
        character.position.y + character.height > area.y
    );
}

// ---------------------- HUD Display --------------------------
function drawHarvesterHUD() {
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.fillRect(canvas.width - 200, 20, 180, 40);
    c.fillStyle = "white";
    c.font = "14px Arial";
    c.fillText(`Harvester: ${Math.floor(harvester.harvested)}`, canvas.width - 190, 45);
}

// ---------------------- Game Loop ----------------------------
function animate() {
    requestAnimationFrame(animate);
    c.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();

    // Ground
    c.fillStyle = ground.color;
    c.fillRect(ground.x, ground.y, ground.width, ground.height);

    // Trigger areas
    triggerAreas.forEach(area => {
        if (area.active) {
            c.fillStyle = area.color;
            c.fillRect(area.x, area.y, area.currentWidth, area.height);
        } else {
            c.fillStyle = "#755c2a";
            c.fillRect(area.x, area.y, area.width, area.height);
        }
    });

    // Update character
    character.speed.x = keys.right ? 2 : keys.left ? -2 : 0;
    character.update();

    // Update harvester
    harvester.update();

    // HUDs
    inventory.drawInventory();
    drawHarvesterHUD();

    // Win condition
    if (triggerAreas.every(a => !a.active)) {
        c.font = "30px Arial";
        c.fillStyle = "lime";
        c.fillText("🌾 Field Cleared! 🌾", canvas.width / 2 - 120, 100);
    }
}

animate();

