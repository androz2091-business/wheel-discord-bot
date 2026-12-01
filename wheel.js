const { join } = require('path');
const { Canvas, createCanvas, loadImage, registerFont } = require('canvas');
// @ts-ignore
const GIFEncoder = require("gif-encoder-2");
const gifken = require('gifken');
const { writeFileSync } = require('fs');

registerFont(join(__dirname, "assets", "Poppins", "Poppins-Bold.ttf"), {
    family: "PoppinsBold",
});

registerFont(join(__dirname, "assets", "Poppins", "Poppins-Regular.ttf"), {
    family: "PoppinsReg",
});

const
    DEFAULT_FOOTER_TEXT = 'mydiscordchat.com',
    DEFAULT_CENTER_ICON_PATH = join(__dirname, 'assets', 'logo.png'),
    DEFAULT_POINTER_PATH = join(__dirname, 'assets', 'pointer.png'),
    DEFAULT_INITIAL_FRAME_PATH = join(__dirname, 'assets', 'first-frame.png');

// Image sources can be file paths or buffers
const createClickImage = async (
    initialFrameSource = DEFAULT_INITIAL_FRAME_PATH,
    backgroundColor = '#000000'
) => {
    const canvas = createCanvas(500, 500);
    const ctx = canvas.getContext("2d");

    const image = await loadImage(initialFrameSource);

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, 500, 500);
    ctx.drawImage(image, 0, 0, 500, 500);

    return ctx;
}

module.exports.createSpinWheel = async (
    data,
    returnCanvas,
    centerIconSource = DEFAULT_CENTER_ICON_PATH,
    backgroundColor = '#000000'
) => {
    const canvas = createCanvas(500, 500);
    const ctx = canvas.getContext("2d");

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 200;

    // Draw the circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI, false);
    ctx.fillStyle = backgroundColor;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = backgroundColor;
    ctx.stroke();

    // this is the angle for each item
    const angle = (2 * Math.PI) / data.length;

    const winnerItem = data.find((i) => i.winner);
    const beforeArray = data.slice(0, data.indexOf(winnerItem));
    const afterArray = data.slice(data.indexOf(winnerItem) + 1);
    data = [winnerItem, ...afterArray, ...beforeArray];

    let startAngle = -angle/2;
    let endAngle = startAngle + angle;
    for (let i = 0; i < data.length; i++) {
        const { color, label } = data[i];

        // Draw the wedge
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle, false);
        ctx.fillStyle = color;
        ctx.fill();

        // Draw the line
        ctx.lineWidth = 1;
        ctx.strokeStyle = "black";
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle, false);
        ctx.stroke();

        // Draw the last line
        if (i === data.length - 1) {
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, endAngle, endAngle + 0.01, false);
            ctx.stroke();
        }

        // Draw the text
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(startAngle + angle / 2);
        //get rgm from hex color
        const [r, g, b] = color
            .substring(1)
            .match(/.{2}/g)
            ?.map((x) => parseInt(x, 16));
        if (r * 0.299 + g * 0.587 + b * 0.114 > 130) {
            ctx.fillStyle = "black";
        } else ctx.fillStyle = "white";
        ctx.font = "23px PoppinsReg";
        let textWidth = ctx.measureText(label).width;
        while (textWidth > radius * 0.65) {
            ctx.font = `${parseInt(ctx.font) - 1}px PoppinsReg`;
            textWidth = ctx.measureText(label).width;
        }
        ctx.fillText(label, radius / 3, 10);
        ctx.restore();

        // Update the angles
        startAngle = endAngle;
        endAngle = startAngle + angle;
        console.log(`start: ${startAngle} end: ${endAngle}`)
    }

    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, 50, 0, 2 * Math.PI, false);
    ctx.fillStyle = backgroundColor;
    ctx.fill();

    // Draw the play button
    const playbutton = await loadImage(centerIconSource);
    ctx.drawImage(playbutton, centerX - 35, centerY - 35, 70, 70);
    ctx.lineWidth = 0;
    ctx.strokeStyle = backgroundColor;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 50, 0, 2 * Math.PI, false);
    ctx.stroke();

    if (returnCanvas) return canvas;

    return canvas.toBuffer("image/png");
};

module.exports.createGIF = async (
    data,
    {
        colors,
        backgroundColor = '#000000',
        footerText = DEFAULT_FOOTER_TEXT,
        centerIconSource = DEFAULT_CENTER_ICON_PATH,
        pointerSource = DEFAULT_POINTER_PATH,
        initialFrameSource = DEFAULT_INITIAL_FRAME_PATH
    } = {}
) => {

    if (colors?.length) data = data.map((item, index) => ({ ...item, color: colors[index % colors.length] }));

    let winnerIndex = data.findIndex((i) => i.winner);
    const winner = data[winnerIndex];
    const itemsBeforeWinner = data.slice(0, winnerIndex);
    const itemsAfterWinner = data.slice(winnerIndex + 1);

    const items = [winner, ...itemsAfterWinner, ...itemsBeforeWinner];

    const spinwheel = await module.exports.createSpinWheel(items, true, centerIconSource, backgroundColor);

    const canvas = createCanvas(500, 500);
    const ctx = canvas.getContext("2d");

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    const encoder = new GIFEncoder(500, 500, "octree", true);
    encoder.start();
    encoder.setRepeat(0);
    encoder.setQuality(10);
    encoder.setThreshold(30);

    encoder.setFrameRate(60);

    const playbutton = await loadImage(centerIconSource);
    const pointer = await loadImage(pointerSource);

    const drawWheel = async (angleInDegree, i) => {

        // Repaint the background, otherwise anti-aliased edges outside the wheel (footer, pointer) build up on every frame
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, 500, 500);

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate((angleInDegree * Math.PI) / 180);
        ctx.drawImage(spinwheel, -centerX, -centerY, 500, 500);
        ctx.restore();

        // Draw the play button
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, 50, 0, 2 * Math.PI, false);
        ctx.fillStyle = backgroundColor;
        ctx.fill();

        // Draw the play button
        ctx.drawImage(playbutton, centerX - 35, centerY - 35, 70, 70);
        ctx.lineWidth = 0;
        ctx.strokeStyle = backgroundColor;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 50, 0, 2 * Math.PI, false);
        ctx.stroke();

        // write text at bottom right, shrinking it until it fits
        if (footerText) {
            ctx.font = '20px PoppinsReg';
            ctx.fillStyle = "white";
            let footerWidth = ctx.measureText(footerText).width;
            while (footerWidth > 460 && parseInt(ctx.font) > 6) {
                ctx.font = `${parseInt(ctx.font) - 1}px PoppinsReg`;
                footerWidth = ctx.measureText(footerText).width;
            }
            ctx.fillText(footerText, Math.min(290, 495 - footerWidth), 480);
        }

        // Draw the pointer
        ctx.save();
        ctx.translate(250, 250);
        ctx.rotate(Math.PI/2);
        ctx.drawImage(pointer, -25, -240, 50, 50);
        ctx.restore();

    };

    let rotationAngleInDegree = 0;
    let rotationAngleIncreaseInDegree = 0.01;

    let rotation = 0;
    const rotationTotal = 140;

    const segment_size = 360 / data.length;
    let winner_angle =
        360 * 2 - (data.length <= 5 ? segment_size / 2 : segment_size);
    // const random = Math.random() * 0.2;
    // winner_angle += random * segment_size;
    console.log(data);
    console.log(`Winner Angle: ${winner_angle}`);
    let i = 0;
    while (rotationTotal > rotation) {
        i += 1;
        /*console.log(
            `Frame ${i}`.padEnd(10),
            "|",
            `Angle: ${rotationAngleInDegree}`.padEnd(27),
            "|",
            `Angle Inc: ${rotationAngleIncreaseInDegree}`
        );*/

        await drawWheel(rotationAngleInDegree);
        if (rotation === 0) encoder.setDelay(3000);
        else encoder.setDelay(24);
        encoder.addFrame(ctx);

        rotationAngleInDegree += rotationAngleIncreaseInDegree;
        rotationAngleIncreaseInDegree *= 1.1;

        rotation++;
    }
    encoder.addFrame(ctx);
    encoder.addFrame(await createClickImage(initialFrameSource, backgroundColor));

    encoder.finish();
    const buffer = encoder.out.getData();

    const reversedBuffer = await gifken.reverse(buffer);
    return Buffer.from(reversedBuffer);
}
