






const canvas = document.querySelector('canvas');
const c = canvas.getContext('2d');

// ---------------------- Canvas & Physics ---------------------
canvas.width = innerWidth - 200;
canvas.height = innerHeight - 200;
const gravity = 0.5;

// ---------------------- Platform & Area -----------------------
const ground = {
    x: 0,
    y: 250,
    width: canvas.width,
    height: canvas.height,
    color: "brown"
};

const triggerArea = {
    x: 500,
    y: 200,
    width: 200,
    height: canvas.height/2,
    color: "green"
};

function drawGround() {
    c.fillStyle = ground.color;
    c.fillRect(ground.x, ground.y, ground.width, ground.height);
}

function drawTriggerArea() {
    c.fillStyle = triggerArea.color;
    c.fillRect(triggerArea.x, triggerArea.y, triggerArea.width, triggerArea.height);
}

// ---------------------- Character ----------------------------
class Character {
    constructor() {
        this.position = { x: 100, y: 100 };
        this.speed = { x: 0, y: 0 };
        this.width = 30;
        this.height = 30;
    }

    draw() {
        c.fillStyle = "blue";
        c.fillRect(this.position.x, this.position.y, this.width, this.height);
    }

    update() {
        this.draw();
        this.position.x += this.speed.x;
        this.position.y += this.speed.y;

        if (this.position.y + this.height + this.speed.y <= ground.y) {
            this.speed.y += gravity;
        } else {
            this.speed.y = 0;
        }
    }
}

// ---------------------- Item -------------------------------
class Item {
    constructor(x, y) {
        this.position = { x, y };
        this.size = { width: 30, height: 30 };
        this.velocity = { x: 0, y: 0 };
        this.color = "red";
        this.pickedUp = false;
        this.interactionfunction = false;
        this.interactiontime = 0;
    }

    draw() {
        if (!this.pickedUp) {
            c.fillStyle = this.color;
            c.fillRect(this.position.x, this.position.y, this.size.width, this.size.height);
        }
    }

    update() {
        if (!this.pickedUp)
        {
            this.draw();

            if (this.interactiontime && this.interactionfunction > 0) {
                if (this.position.x + this.size.width > triggerArea.x + triggerArea.width) {
                    this.velocity.x = 2;
                    this.startFunction = false;
                }
                else {
                    this.position.x += this.velocity.x;
                    this.interactiontime--;

                }
                
            }
            else {
                this.interactionfunction = false;
                this.velocity.x = 0;
            }
            this.position.y += this.velocity.y;

            if (this.position.y + this.size.height <= ground.y) {
                this.velocity.y += gravity;
            } else {
                this.velocity.y = 0;
            }
            
        }
    }

    checkPickup(character) {
        if (
            character.position.x < this.position.x + this.size.width &&
            character.position.x + character.width > this.position.x &&
            character.position.y < this.position.y + this.size.height &&
            character.position.y + character.height > this.position.y
        ) {
            c.fillStyle = "black";
            c.fillText("Press Enter to pick up item", 10, 20);
            return true;
        }
        return false;
    }

    startFunction() {
        this.interactionfunction = true;
        this.velocity.x = 2;
        this.interactiontime = 240;
    }
}

// ---------------------- Inventory -------------------------------
class Inventory {
    constructor() {
        this.items = [];
    }

    addItem(item) {
        if (!item.pickedUp && this.items.length === 0) {
            item.pickedUp = true;
            this.items.push(item);
            console.log("Item added to inventory", this.items);
        }
    }

    dropItem(character) {
        if (this.items.length > 0) {
            const item = this.items.pop();
            item.pickedUp = false;
            item.position.x = character.position.x;
            item.position.y = character.position.y;
            item.velocity.y = 0;
            console.log("Item dropped", item);
            return item;
        }
        return null;
    }
    drawInventory() {
    const padding = 10;
    const boxWidth = 150;
    const boxHeight = 50;

    // Draw the inventory box
    c.fillStyle = "rgba(0, 0, 0, 0.5)";
    c.fillRect(padding, padding, boxWidth, boxHeight);

    // Draw the label
    c.fillStyle = "white";
    c.font = "14px Arial";
    c.fillText("Inventory:", padding + 10, padding + 20);

    // List item(s)
    inventory.items.forEach((item, index) => {
        c.fillText(`• ${item.color}`, padding + 10, padding + 35 + index * 15);
    });
}

}

// ---------------------- Game State ----------------------------
const character = new Character();
const item = new Item(250, 0);
const inventory = new Inventory();


//----------------------- Water level --------------------------



// ---------------------- Controls -----------------------------
const keys = {
    right: false,
    left: false,
    up: false,
    down: false
};

addEventListener("keydown", ({ keyCode }) => {
    switch (keyCode) {
        case 68: keys.right = true; break;
        case 65: keys.left = true; break;
        case 87: keys.up = true; break;
        case 83: keys.down = true; break;
        case 13: // Enter to pick up
            if (item.checkPickup(character)) {
                inventory.addItem(item);
            }
            break;
        case 76: // 'L' to drop
            if (isInTriggerArea(character, triggerArea)) {
                const dropped = inventory.dropItem(character);
                if (dropped) {
                    dropped.velocity.y = gravity;
                    dropped.startFunction();
                    
                }
            }
            break;
        case 69: // 'E' to interact
            if (isInTriggerArea(character, triggerArea)) {
                console.log("Interacted with area.");
            }
            break;
    }
});

addEventListener("keyup", ({ keyCode }) => {
    switch (keyCode) {
        case 68: keys.right = false; break;
        case 65: keys.left = false; break;
        case 87: keys.up = false; break;
        case 83: keys.down = false; break;
    }
});

function isInTriggerArea(character, area) {
    return (
        character.position.x < area.x + area.width &&
        character.position.x + character.width > area.x &&
        character.position.y < area.y + area.height &&
        character.position.y + character.height > area.y
    );
}

// ---------------------- Game Loop ----------------------------
function animate() {
    requestAnimationFrame(animate);
    c.clearRect(0, 0, canvas.width, canvas.height);

    drawGround();
    drawTriggerArea();

    // Handle movement
    if (keys.right) character.speed.x = 2;
    else if (keys.left) character.speed.x = -2;
    else character.speed.x = 0;

    if (keys.up && character.speed.y === 0) {
        character.speed.y = -10; // Jump
    }

    character.update();
    item.update();
    if (item.interactionfunction != false) {
        c.fillStyle = "black";
        c.fillText("water level", 50, 40);
    }

    // Check for pickup prompt
    if (item.checkPickup(character)) {
        item.color = "green";
    } else {
        item.color = "red";
    }

    // Check for pickup prompt
    if (item.checkPickup(character)) {
        item.color = "green";
    } else {
        item.color = "red";
    }

    // ✅ Draw inventory after all updates
    inventory.drawInventory();

}

animate();











