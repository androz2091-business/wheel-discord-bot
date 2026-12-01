import { join as joinPath } from 'node:path';

import createFastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyStatic from '@fastify/static';

import {
    DEFAULT_STYLE_FIELDS,
    IMAGE_KINDS,
    styleSchema,
    pickStyleFields,
    getImagePath,
    getDefaultImagePath,
    saveImage,
    deleteImage,
    deleteStyleFiles,
    getDraftRenderStyle
} from './styles.js';

export const initFastify = async ({
    apiKey,
    port,
    getData,
    setData,
    previewStyle,
    runItem
}) => {
    const fastify = createFastify();
    fastify.register(fastifyCors);
    fastify.register(
        fastifyStatic,
        {
            root: joinPath(process.cwd(), 'public'),
            prefix: '/',
            index: 'main.html'
        }
    );
    fastify.addContentTypeParser(
        [
            'image/png',
            'image/jpeg',
            'image/gif',
            'image/webp'
        ],
        {
            parseAs: 'buffer',
            bodyLimit: 10 * 1024 * 1024
        },
        (
            request,
            body,
            done
        ) => done(null, body)
    );
    fastify.addHook(
        'onRequest',
        (
            request,
            reply,
            done
        ) => {
            if(request.url.startsWith('/api') && request.headers['authorization'] !== `Apikey ${apiKey}`)
                reply.code(401).send();
            done();
        }
    );
    fastify.post(
        '/api/schedule',
        async (
            request,
            reply
        ) => {
            const { schedule } = getData();
            schedule.push({
                ...request.body,
                id: Bun.randomUUIDv7()
            });
            await setData({ schedule });
            reply.code(201).send();
        }
    );
    fastify.get(
        '/api/schedule',
        async (
            request,
            reply
        ) => {
            reply.send(getData().schedule);
        }
    );
    fastify.patch(
        '/api/schedule/:id',
        async (
            request,
            reply
        ) => {
            const
                { schedule } = getData(),
                itemIndex = schedule.findIndex(item => item.id === request.params.id);
            Object.assign(schedule[itemIndex], request.body);
            await setData({ schedule });
            reply.code(204).send();
        }
    );
    fastify.post(
        '/api/schedule/:id/run',
        async (
            request,
            reply
        ) => {
            const isRun = await runItem(request.params.id);
            reply.code(isRun ? 204 : 404).send();
        }
    );
    fastify.delete(
        '/api/schedule/:id',
        async (
            request,
            reply
        ) => {
            const
                { schedule } = getData(),
                itemIndex = schedule.findIndex(item => item.id === request.params.id);
            schedule.splice(itemIndex, 1);
            await setData({ schedule });
            reply.code(204).send();
        }
    );
    fastify.get(
        '/api/styles',
        async (
            request,
            reply
        ) => {
            reply.send(getData().styles);
        }
    );
    fastify.post(
        '/api/styles',
        async (
            request,
            reply
        ) => {
            const
                { styles } = getData(),
                id = Bun.randomUUIDv7();
            styles.push({
                ...DEFAULT_STYLE_FIELDS,
                ...pickStyleFields(request.body),
                id
            });
            const [{ reason }] = await Promise.allSettled([setData({ styles })]);
            if(reason)
                return reply.code(400).send({ message: reason.message });
            reply.code(201).send(getData().styles.find(style => style.id === id));
        }
    );
    fastify.patch(
        '/api/styles/:id',
        async (
            request,
            reply
        ) => {
            const
                { styles } = getData(),
                style = styles.find(style => style.id === request.params.id);
            if(!style)
                return reply.code(404).send();
            Object.assign(style, pickStyleFields(request.body));
            const [{ reason }] = await Promise.allSettled([setData({ styles })]);
            if(reason)
                return reply.code(400).send({ message: reason.message });
            reply.send(getData().styles.find(({ id }) => id === style.id));
        }
    );
    fastify.delete(
        '/api/styles/:id',
        async (
            request,
            reply
        ) => {
            const
                { schedule, styles } = getData(),
                styleIndex = styles.findIndex(style => style.id === request.params.id);
            if(styleIndex === -1)
                return reply.code(404).send();
            styles.splice(styleIndex, 1);
            for(const item of schedule)
                if(item.styleId === request.params.id)
                    item.styleId = null;
            await setData({ schedule, styles });
            await deleteStyleFiles(request.params.id);
            reply.code(204).send();
        }
    );
    // Renders a style as it is being edited, nothing is saved. New images are sent as base64 in the body.
    fastify.post(
        '/api/styles/preview',
        {
            bodyLimit: 50 * 1024 * 1024
        },
        async (
            request,
            reply
        ) => {
            const
                { id, images } = request.body ?? {},
                storedStyle = getData().styles.find(style => style.id === id),
                draft = {
                    ...DEFAULT_STYLE_FIELDS,
                    ...pickStyleFields(request.body),
                    id: Bun.randomUUIDv7()
                },
                // The name does not matter for a preview
                [{ value: validatedDraft, reason }] = await Promise.allSettled([
                    styleSchema.validateAsync({ ...draft, name: draft.name || 'Preview' })
                ]);
            if(reason)
                return reply.code(400).send({ message: reason.message });
            const [{ value: renderStyle, reason: imageReason }] = await Promise.allSettled([
                getDraftRenderStyle(validatedDraft, storedStyle, images)
            ]);
            if(imageReason)
                return reply.code(400).send({ message: 'Invalid or unsupported image' });
            reply.type('image/gif').send(await previewStyle(renderStyle));
        }
    );
    fastify.get(
        '/api/styles/:id/images/:kind',
        async (
            request,
            reply
        ) => {
            const
                { id, kind } = request.params,
                style = getData().styles.find(style => style.id === id);
            if(!IMAGE_KINDS[kind] || id !== 'default' && !style?.[IMAGE_KINDS[kind].flag])
                return reply.code(404).send();
            reply
                .type('image/png')
                .send(
                    Buffer.from(
                        await Bun.file(id === 'default' ? getDefaultImagePath(kind) : getImagePath(id, kind)).arrayBuffer()
                    )
                );
        }
    );
    fastify.put(
        '/api/styles/:id/images/:kind',
        async (
            request,
            reply
        ) => {
            const { id, kind } = request.params;
            if(!getData().styles.some(style => style.id === id) || !IMAGE_KINDS[kind])
                return reply.code(404).send();
            if(!Buffer.isBuffer(request.body))
                return reply.code(415).send({ message: 'Unsupported image type' });
            const [{ reason }] = await Promise.allSettled([saveImage(id, kind, request.body)]);
            if(reason)
                return reply.code(400).send({ message: 'Invalid or unsupported image' });
            // The data is read again since it may have changed while the image was being saved
            const
                { styles } = getData(),
                style = styles.find(style => style.id === id);
            if(!style)
                return reply.code(404).send();
            style[IMAGE_KINDS[kind].flag] = true;
            await setData({ styles });
            reply.code(204).send();
        }
    );
    fastify.delete(
        '/api/styles/:id/images/:kind',
        async (
            request,
            reply
        ) => {
            const { id, kind } = request.params;
            if(!getData().styles.some(style => style.id === id) || !IMAGE_KINDS[kind])
                return reply.code(404).send();
            await deleteImage(id, kind);
            const
                { styles } = getData(),
                style = styles.find(style => style.id === id);
            if(!style)
                return reply.code(404).send();
            style[IMAGE_KINDS[kind].flag] = false;
            await setData({ styles });
            reply.code(204).send();
        }
    );
    await fastify.listen({
        port,
        host: '0.0.0.0'
    });
};