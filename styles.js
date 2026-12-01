import {
    mkdir,
    rm
} from 'node:fs/promises';
import { join as joinPath } from 'node:path';

import Joi from 'joi';
import {
    createCanvas,
    loadImage
} from 'canvas';

export const
    DEFAULT_STYLE_FIELDS = {
        colors: [
            '#524135',
            '#8c643c',
            '#a07955',
            '#c49c6c',
            '#bc966c'
        ],
        backgroundColor: '#000000',
        footerText: 'mydiscordchat.com'
    },
    // Each kind is stored as `styles/<styleId>/<kind>.png`, flagged on the style by `flag`
    IMAGE_KINDS = {
        centerIcon: {
            flag: 'hasCenterIcon',
            defaultFile: 'logo.png',
            maxSize: 256
        },
        pointer: {
            flag: 'hasPointer',
            defaultFile: 'pointer.png',
            maxSize: 256
        },
        initialFrame: {
            flag: 'hasInitialFrame',
            defaultFile: 'first-frame.png',
            maxSize: 500,
            isFixedSize: true
        }
    },
    colorSchema = Joi.string().pattern(/^#[0-9a-fA-F]{6}$/),
    styleSchema = Joi.object({
        id: Joi
            .string()
            .uuid({
                version: 'uuidv7'
            })
            .required(),
        name: Joi.string().trim().min(1).max(50).required(),
        colors: Joi.array().items(colorSchema).min(1).max(20).required(),
        backgroundColor: colorSchema.required(),
        footerText: Joi.string().trim().allow('').max(100).required(),
        hasCenterIcon: Joi.boolean().default(false),
        hasPointer: Joi.boolean().default(false),
        hasInitialFrame: Joi.boolean().default(false)
    }),
    pickStyleFields = ({
        name,
        colors,
        backgroundColor,
        footerText
    } = {}) => Object.fromEntries(
        Object
            .entries({
                name,
                colors,
                backgroundColor,
                footerText
            })
            .filter(([, value]) => value !== undefined)
    ),
    getImagePath = (
        styleId,
        kind
    ) => joinPath(STYLES_DIR, styleId, `${kind}.png`),
    getDefaultImagePath = kind => joinPath(import.meta.dir, 'assets', IMAGE_KINDS[kind].defaultFile),
    normalizeImage = async (
        kind,
        buffer
    ) => {
        const
            { maxSize, isFixedSize } = IMAGE_KINDS[kind],
            image = await loadImage(buffer),
            // The wheel stretches images into square boxes, so pad them to a square instead of distorting them
            size = isFixedSize ? maxSize : Math.min(maxSize, Math.max(image.width, image.height)),
            canvas = createCanvas(size, size),
            ctx = canvas.getContext('2d'),
            scale = Math.min(size / image.width, size / image.height),
            [width, height] = [image.width * scale, image.height * scale];
        ctx.drawImage(
            image,
            (size - width) / 2,
            (size - height) / 2,
            width,
            height
        );
        return canvas.toBuffer('image/png');
    },
    saveImage = async (
        styleId,
        kind,
        buffer
    ) => {
        const png = await normalizeImage(kind, buffer);
        await mkdir(joinPath(STYLES_DIR, styleId), { recursive: true });
        await Bun.write(getImagePath(styleId, kind), png);
    },
    deleteImage = (
        styleId,
        kind
    ) => rm(getImagePath(styleId, kind), { force: true }),
    deleteStyleFiles = styleId => rm(joinPath(STYLES_DIR, styleId), { recursive: true, force: true }),
    // Converts a stored style into the parameters `createGIF` expects, missing fields fall back to the defaults
    getRenderStyle = style => style && {
        colors: style.colors,
        backgroundColor: style.backgroundColor,
        footerText: style.footerText,
        ...Object.fromEntries(
            Object
                .entries(IMAGE_KINDS)
                .filter(([, { flag }]) => style[flag])
                .map(([kind]) => [`${kind}Source`, getImagePath(style.id, kind)])
        )
    },
    // Same as `getRenderStyle` for a style being edited, `images` holds the pending changes by kind:
    // `{ data }` is a new base64 image, `{ isReset }` goes back to the default, no entry keeps the stored image
    getDraftRenderStyle = async (
        draft,
        storedStyle,
        images = {}
    ) => ({
        colors: draft.colors,
        backgroundColor: draft.backgroundColor,
        footerText: draft.footerText,
        ...Object.fromEntries(
            (
                await Promise.all(
                    Object
                        .entries(IMAGE_KINDS)
                        .map(async ([kind, { flag }]) => [
                            `${kind}Source`,
                            images[kind]?.data ? await normalizeImage(kind, Buffer.from(images[kind].data, 'base64'))
                            : !images[kind]?.isReset && storedStyle?.[flag] ? getImagePath(storedStyle.id, kind)
                                                                              : undefined
                        ])
                )
            ).filter(([, source]) => source)
        )
    });

const STYLES_DIR = joinPath(import.meta.dir, 'styles');
