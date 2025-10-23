const canvas = document.querySelector('canvas')
const c = canvas.getContext('2d')



canvas.width = innerWidth - 200
canvas.height = innerHeight - 350
const gravity = 1.5

const ground = [];
ground.push({ x: 0, y: 200, w: canvas.width, h: canvas.height / 2, color: 'blue' })
const AreaOfInteraction = [];
AreaOfInteraction.push({ x: 1000, y: 170, w: 40, h: 40, color: "green" })


let DrawGround = function () {

    for (let g of ground) {
        c.fillStyle = g.color;
        c.fillRect(g.x, g.y, g.w, g.h);
    }
}
let DrawAreaOfInteraction = function () {
    for (let D of AreaOfInteraction) {
        c.fillStyle = D.color;
        c.fillRect(D.x, D.y, D.w, D.h);

    }
}
