// ---------------------- Canvas Setup -------------------------
const canvas = document.querySelector("canvas");
const c = canvas.getContext("2d");

canvas.width = innerWidth - 200;
canvas.height = innerHeight - 200;
const gravity = 0.5;

// ---------------------- Background ---------------------------
const background = new Image();
background.src = "8666420.jpg";
let bgLoaded = false;
background.onload = () => (bgLoaded = true);

function drawBackground() {
    if (bgLoaded) c.drawImage(background, 0, 0, canvas.width, canvas.height);
    else {
        c.fillStyle = "#a7c957";
        c.fillRect(0, 0, canvas.width, canvas.height);
    }
}

// ---------------------- Ground -------------------------------
const ground = {
    x: 0,
    y: canvas.height - 100,
    width: canvas.width,
    height: 100,
    color: "green"
};

function drawGround() {
    c.fillStyle = ground.color;
    c.fillRect(ground.x, ground.y, ground.width, ground.height);
}

// ---------------------- Trigger Area -------------------------
class TriggerArea {
    constructor(x, y, width, height, color = "yellow") {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
    }

    draw() {
        c.fillStyle = this.color;
        c.fillRect(this.x, this.y, this.width, this.height);
        c.strokeStyle = "black";
        c.lineWidth = 3;
        c.strokeRect(this.x, this.y, this.width, this.height);
    }
}

const triggerArea = new TriggerArea(500, ground.y-120, 500, 120);

// ---------------------- Utility ------------------------------
function isInTriggerArea(entity, area) {
    return (
        entity.position.x < area.x + area.width &&
        entity.position.x + entity.width > area.x &&
        entity.position.y < area.y + area.height &&
        entity.position.y + entity.height > area.y
    );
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
        this.holdingItem = null;

        this.image.onload = () => {
            this.isLoaded = true;
            this.frameWidth = this.image.width / this.cols;
            this.frameHeight = this.image.height / this.rows;
            this.width = this.frameWidth * 1.5;
            this.height = this.frameHeight * 1.5;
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
        this.position.x += this.speed.x;
        this.position.y += this.speed.y;

        // Keep inside canvas
        this.position.x = Math.max(0, Math.min(this.position.x, canvas.width - this.width));

        // Gravity and ground collision
        if (this.position.y + this.height >= ground.y) {
            this.speed.y = 0;
            this.position.y = ground.y - this.height;
            this.isJumping = false;
        } else {
            this.speed.y += gravity;
        }

        // Carry item smoothly
        if (this.holdingItem) {
            this.holdingItem.position.x = this.position.x + (this.facing === "right" ? 40 : -40);
            this.holdingItem.position.y = this.position.y + 20;
        }

        // Animate sprite
        this.frameElapsed++;
        if ((this.speed.x !== 0 || this.isJumping) && this.frameElapsed % this.frameHold === 0) {
            this.currentFrame = (this.currentFrame + 1) % this.cols;
        } else if (this.speed.x === 0 && !this.isJumping) {
            this.currentFrame = 0;
        }

        this.draw();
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

// ---------------------- Base Item ----------------------------
class Item {
    constructor(x, y, width, height, color, name) {
        this.position = { x, y };
        this.width = width;
        this.height = height;
        this.color = color;
        this.name = name;
        this.pickedUp = false;
        this.placed = false;
    }

    draw() {
        if (!this.pickedUp || this.placed) {
            c.fillStyle = this.color;
            c.fillRect(this.position.x, this.position.y, this.width, this.height);
            c.strokeStyle = "black";
            c.strokeRect(this.position.x, this.position.y, this.width, this.height);
        }
    }

    pickUp(character) {
        if (
            !this.pickedUp &&
            Math.abs(character.position.x - this.position.x) < 60 &&
            Math.abs(character.position.y - this.position.y) < 60
        ) {
            this.pickedUp = true;
            character.holdingItem = this;
            this.placed = false;
        }
    }

    drop(character) {
        if (this.pickedUp) {
            this.pickedUp = false;
            this.placed = true;
            character.holdingItem = null;
        }
    }
}

// ---------------------- Drone Item ---------------------------
class Drone extends Item {
    constructor(x, y, area) {
        super(x, y, 60, 30, "gray", "Drone");
        this.area = area;
        this.velocity = { x: 2 };
    }

    update(pests) {
        // Reset detection when drone is carried
        if (!this.placed) {
            pests.forEach(p => (p.detected = false));
        }

        if (this.placed && isInTriggerArea(this, this.area)) {
            // Move back and forth
            this.position.x += this.velocity.x;
            if (
                this.position.x + this.width >= this.area.x + this.area.width ||
                this.position.x <= this.area.x
            ) {
                this.velocity.x *= -1;
            }

            // Detect all pests in area
            pests.forEach(pest => {
                if (isInTriggerArea(pest, this.area)) pest.detected = true;
            });

            this.color = "#ffcc00"; // Active color
        } else {
            this.color = "gray";
        }

        this.draw();
    }
}

// ---------------------- Pest -------------------------------
class Pest {
    constructor(area) {
        this.area = area;
        this.size = { width: 25, height: 25 };
        this.position = {
            x: Math.random() * (area.width - this.size.width) + area.x,
            y: Math.random() * (area.height - this.size.height) + area.y
        };
        this.detected = false;
        this.removed = false;
    }

    draw() {
        if (this.removed) return;
        c.fillStyle = this.detected ? "red" : "purple";
        c.fillRect(this.position.x, this.position.y, this.size.width, this.size.height);
    }

    tryRemove(character) {
        if (this.removed || !this.detected) return false;

        const closeEnough =
            Math.abs(character.position.x - this.position.x) < 50 &&
            Math.abs(character.position.y - this.position.y) < 50;

        if (closeEnough) {
            this.removed = true;
            return true;
        }
        return false;
    }
}

// ---------------------- Game Objects ------------------------
const character = new Character("george.png");
const trigger = triggerArea;
const droneItem = new Drone(300, ground.y - 40, trigger);
let pests = [new Pest(trigger), new Pest(trigger), new Pest(trigger)];
let message = "";

// ---------------------- Controls ----------------------------
const keys = { right: false, left: false, up: false };

addEventListener("keydown", ({ key }) => {
    switch (key.toLowerCase()) {
        case "d":
            keys.right = true;
            break;
        case "a":
            keys.left = true;
            break;
        case "w":
            if (!character.isJumping) {
                character.speed.y = -10;
                character.isJumping = true;
            }
            break;
        case "e":
            droneItem.pickUp(character);
            break;
        case "q":
            droneItem.drop(character);
            break;
        case "r":
            pests.forEach(p => p.tryRemove(character));
            break;
    }
});

addEventListener("keyup", ({ key }) => {
    if (key.toLowerCase() === "d") keys.right = false;
    if (key.toLowerCase() === "a") keys.left = false;
});

// ---------------------- Game Loop ---------------------------
function animate() {
    requestAnimationFrame(animate);
    drawBackground();
    drawGround();
    trigger.draw();

    character.speed.x = keys.right ? 2 : keys.left ? -2 : 0;
    character.update();
    droneItem.update(pests);

    pests.forEach(p => p.draw());

    if (pests.every(p => p.removed) && message === "") {
        message = "✅ All pests removed!";
    }

    if (message) {
        c.font = "20px Arial";
        c.fillStyle = "green";
        c.fillText(message, trigger.x + 10, trigger.y - 20);
    }
}

animate();
