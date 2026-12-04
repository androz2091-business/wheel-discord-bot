import {
    createApp,
    defineComponent
} from 'vue';
import { createEmitter } from 'simpler-emitter';
import axios from 'axios';
import * as Sentry from '@sentry/browser';
import dayjs from 'dayjs';
import dayjsPluginDuration from 'dayjsPluginDuration';
import dayjsPluginRelativeTime from 'dayjsPluginRelativeTime';
import dayjsPluginLocalizedFormat from 'dayjsPluginLocalizedFormat';
import humanize from 'humanize-duration';

dayjs.extend(dayjsPluginDuration);
dayjs.extend(dayjsPluginRelativeTime);
dayjs.extend(dayjsPluginLocalizedFormat);

const emitter = createEmitter();

Sentry.init({
    dsn: 'https://776f8b03278c4186b380924bc9a46ff2@glitchtip.kaki87.net/4',
    environment: window.location.hostname === 'wheelbot.mypokerradio.com' ? 'production' : 'development',
    beforeSend: (event, hint) => {
        emitter.emit('sentryCapturedError', hint.originalException);
        return event;
    }
});

const
    IMAGE_FIELDS = [
        {
            kind: 'centerIcon',
            flag: 'hasCenterIcon',
            label: 'Center icon',
            hint: 'Shown in the middle of the wheel.'
        },
        {
            kind: 'pointer',
            flag: 'hasPointer',
            label: 'Arrow',
            hint: 'Points at the winner, on the right of the wheel.'
        },
        {
            kind: 'initialFrame',
            flag: 'hasInitialFrame',
            label: 'Initial frame',
            hint: 'Shown before the wheel spins. Use a 500 × 500 px image.'
        }
    ],
    ACCEPTED_IMAGE_TYPES = [
        'image/png',
        'image/jpeg',
        'image/gif',
        'image/webp'
    ],
    MAX_IMAGE_SIZE = 10 * 1024 * 1024,
    MAX_COLORS = 20,
    createStyleDraft = style => ({
        id: style?.id,
        name: style?.name ?? '',
        colors: [...style?.colors ?? ['#524135', '#8c643c', '#a07955', '#c49c6c', '#bc966c']],
        backgroundColor: style?.backgroundColor ?? '#000000',
        footerText: style?.footerText ?? 'mydiscordchat.com',
        images: Object.fromEntries(
            IMAGE_FIELDS.map(({ kind, flag }) => [
                kind,
                {
                    isStored: !!style?.[flag],
                    isReset: false,
                    file: undefined,
                    url: undefined
                }
            ])
        )
    }),
    getDraftFields = ({
        name,
        colors,
        backgroundColor,
        footerText
    }) => ({
        name,
        colors,
        backgroundColor,
        footerText
    }),
    readFileAsBase64 = file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    }),
    getErrorMessage = reason => reason.response?.data?.message || reason.message || 'Unknown error',
    durationInput = defineComponent({
        props: [
            'modelValue',
            'isInvalid'
        ],
        emits: [
            'update:modelValue'
        ],
        data: () => ({
            uuid: crypto.randomUUID().slice(-5)
        }),
        computed: {
            yearsValue: {
                get: function(){
                    return this.modelValue.years || undefined;
                },
                set: function(value){
                    this.$emit(
                        'update:modelValue',
                        { ...this.modelValue, years: value || undefined }
                    );
                }
            },
            monthsValue: {
                get: function(){
                    return this.modelValue.months || undefined;
                },
                set: function(value){
                    this.$emit(
                        'update:modelValue',
                        { ...this.modelValue, months: value || undefined }
                    );
                }
            },
            daysValue: {
                get: function(){
                    return this.modelValue.days || undefined;
                },
                set: function(value){
                    this.$emit(
                        'update:modelValue',
                        { ...this.modelValue, days: value || undefined }
                    );
                }
            },
            hoursValue: {
                get: function(){
                    return this.modelValue.hours || undefined;
                },
                set: function(value){
                    this.$emit(
                        'update:modelValue',
                        { ...this.modelValue, hours: value || undefined }
                    );
                }
            },
            minutesValue: {
                get: function(){
                    return this.modelValue.minutes || undefined;
                },
                set: function(value){
                    this.$emit(
                        'update:modelValue',
                        { ...this.modelValue, minutes: value || undefined }
                    );
                }
            },
            secondsValue: {
                get: function(){
                    return this.modelValue.seconds || undefined;
                },
                set: function(value){
                    this.$emit(
                        'update:modelValue',
                        { ...this.modelValue, seconds: value || undefined }
                    );
                }
            }
        },
        template: `
            <div class="durationInput">
                <div
                    class="input-group"
                    style="display: contents"
                >
                    <label
                        class="durationInput__label input-group-text"
                        :for="'durationInput__label--years--' + uuid"
                    >Years</label>
                    <input
                        class="durationInput__input form-control"
                        :class="{ 'is-invalid': isInvalid }"
                        :id="'durationInput__label--years--' + uuid"
                        type="number"
                        min="0"
                        placeholder="0"
                        v-model="yearsValue"
                    >
                </div>
                <div
                    class="input-group"
                    style="display: contents"
                >
                    <label
                        class="durationInput__label input-group-text"
                        :for="'durationInput__label--months--' + uuid"
                    >Months</label>
                    <input
                        class="durationInput__input form-control"
                        :class="{ 'is-invalid': isInvalid }"
                        :id="'durationInput__label--months--' + uuid"
                        type="number"
                        min="0"
                        placeholder="0"
                        v-model="monthsValue"
                    >
                </div>
                <div
                    class="input-group"
                    style="display: contents"
                >
                    <label
                        class="durationInput__label input-group-text"
                        :for="'durationInput__label--days--' + uuid"
                    >Days</label>
                    <input
                        class="durationInput__input form-control"
                        :class="{ 'is-invalid': isInvalid }"
                        :id="'durationInput__label--days--' + uuid"
                        type="number"
                        min="0"
                        placeholder="0"
                        v-model="daysValue"
                    >
                </div>
                <div
                    class="input-group"
                    style="display: contents"
                >
                    <label
                        class="durationInput__label input-group-text"
                        :for="'durationInput__label--hours--' + uuid"
                    >Hours</label>
                    <input
                        class="durationInput__input form-control"
                        :class="{ 'is-invalid': isInvalid }"
                        :id="'durationInput__label--hours--' + uuid"
                        type="number"
                        min="0"
                        placeholder="0"
                        v-model="hoursValue"
                    >
                </div>
                <div
                    class="input-group"
                    style="display: contents"
                >
                    <label
                        class="durationInput__label input-group-text"
                        :for="'durationInput__label--minutes--' + uuid"
                    >Minutes</label>
                    <input
                        class="durationInput__input form-control"
                        :class="{ 'is-invalid': isInvalid }"
                        :id="'durationInput__label--minutes--' + uuid"
                        type="number"
                        min="0"
                        placeholder="0"
                        v-model="minutesValue"
                    >
                </div>
                <div
                    class="input-group"
                    style="display: contents"
                >
                    <label
                        class="durationInput__label input-group-text"
                        :for="'durationInput__label--seconds--' + uuid"
                    >Secs.</label>
                    <input
                        class="durationInput__input form-control"
                        :class="{ 'is-invalid': isInvalid }"
                        :id="'durationInput__label--seconds--' + uuid"
                        type="number"
                        min="0"
                        placeholder="0"
                        v-model="secondsValue"
                    >
                </div>
            </div>
        `
    }),
    EditItem = defineComponent({
        components: {
            durationInput
        },
        props: [
            'item',
            'cancel',
            'save'
        ],
        data: () => ({
            isEnabledInput: undefined,
            messageContentInput: undefined,
            selectionModeInput: undefined,
            topChatterCountInput: undefined,
            topChatterHoursInput: undefined,
            runDurationInput: undefined,
            startTimestampInput: undefined,
            intervalInput: undefined,
            durationInput: undefined,
            isRunDurationInvalid: false,
            isSaving: false
        }),
        methods: {
            onSubmit: async function(){
                if(this.selectionModeInput === 'reaction' && !dayjs.duration(this.runDurationInput).valueOf())
                    return this.isRunDurationInvalid = true;
                this.isSaving = true;
                await this.save({
                    startTimestamp: dayjs(this.startTimestampInput).valueOf(),
                    isEnabled: this.isEnabledInput,
                    selectionMode: this.selectionModeInput,
                    topChatterCount: Math.max(1, parseInt(this.topChatterCountInput, 10) || 5),
                    topChatterHours: Math.max(1, parseInt(this.topChatterHoursInput, 10) || 24),
                    runDuration: this.runDurationInput,
                    duration: this.durationInput,
                    interval: this.intervalInput,
                    messageContent: this.messageContentInput
                });
            },
            insertCountdown: function(){
                if(this.isRunDurationInvalid) return;
                this.messageContentInput ??= '';
                this.messageContentInput += `**Wheel Spins** <t:${
                    dayjs(this.startTimestampInput)
                        .add(dayjs.duration(this.runDurationInput).asMilliseconds(), 'milliseconds')
                        .unix()
                }:R>`;
            }
        },
        beforeMount: function(){
            this.isEnabledInput = this.item.isEnabled || false;
            this.messageContentInput = this.item.messageContent;
            this.selectionModeInput = this.item.selectionMode || 'reaction';
            this.topChatterCountInput = this.item.topChatterCount ?? 5;
            this.topChatterHoursInput = this.item.topChatterHours ?? 24;
            this.runDurationInput = this.item.runDuration || {};
            this.startTimestampInput = dayjs(this.item.startTimestamp).format('YYYY-MM-DDTHH:mm:ss');
            this.intervalInput = this.item.interval || {};
            this.durationInput = this.item.duration || {};
            this.$watch(
                () => this.runDurationInput,
                () => this.isRunDurationInvalid = dayjs.duration(this.runDurationInput).valueOf() === 0
            );
        },
        //language=Vue
        template: `
            <div
                class="EditItem modal"
                aria-modal="true"
                role="dialog"
            ><div
                class="modal-dialog"
            ><div
                class="modal-content"
            ><form
                style="display: contents"
                @submit.prevent="onSubmit"
            ><fieldset
                style="display: contents"
                :disabled="isSaving"
            >
                <div class="modal-header">
                    <h5
                        class="modal-title"
                    >
                        <template
                            v-if="item.id"
                        >Editing item #{{item.id.slice(-5)}}</template>
                        <template
                            v-else
                        >Creating new item</template>
                    </h5>
                    <button
                        class="btn-close"
                        aria-label="Close"
                        type="button"
                        @click="cancel"
                    ></button>
                </div>
                <div
                    class="EditItem__form modal-body"
                >
                    <label
                        class="form-switch"
                        style="display: flex; column-gap: 0.5rem"
                    >
                        <input
                            class="form-check-input"
                            type="checkbox"
                            role="switch"
                            v-model="isEnabledInput"
                        >
                        <span>Enabled</span>
                    </label>
                    <label style="display: contents">
                        <span>Content</span>
                        <textarea
                            class="form-control"
                            name="content"
                            required
                            placeholder="Hello, World!"
                            style="resize: none; height: 5rem"
                            v-model="messageContentInput"
                            ref="contentInput"
                        ></textarea>
                    </label>
                    <span>Selection mode</span>
                    <div class="EditItem__form__selectionMode">
                        <label
                            class="EditItem__form__selectionMode__input"
                        ><input
                            class="form-check-input"
                            type="radio"
                            name="selectionMode"
                            value="reaction"
                            v-model="selectionModeInput"
                        >Reaction</label>
                        <label
                            class="EditItem__form__selectionMode__input"
                        ><input
                            class="form-check-input"
                            type="radio"
                            name="selectionMode"
                            value="clanMember"
                            v-model="selectionModeInput"
                        >Clan member</label>
                        <label
                            class="EditItem__form__selectionMode__input"
                        ><input
                            class="form-check-input"
                            type="radio"
                            name="selectionMode"
                            value="online"
                            v-model="selectionModeInput"
                        >Online</label>
                        <label
                            class="EditItem__form__selectionMode__input"
                        ><input
                            class="form-check-input"
                            type="radio"
                            name="selectionMode"
                            value="clanMemberAndOnline"
                            v-model="selectionModeInput"
                        >Clan + online</label>
                        <label
                            class="EditItem__form__selectionMode__input"
                            style="grid-column: 1 / -1"
                        ><input
                            class="form-check-input"
                            type="radio"
                            name="selectionMode"
                            value="topChatter"
                            v-model="selectionModeInput"
                        >
                            Top
                            <input
                                type="number"
                                class="form-control"
                                style="width: 3rem"
                                min="1"
                                v-model.number="topChatterCountInput"
                                :disabled="selectionModeInput !== 'topChatter'"
                            >
                            chatter of the past
                            <input
                                type="number"
                                class="form-control"
                                style="width: 3rem"
                                min="1"
                                v-model.number="topChatterHoursInput"
                                :disabled="selectionModeInput !== 'topChatter'"
                            >
                            hours
                        </label>
                    </div>
                    <template
                        v-if="selectionModeInput === 'reaction'"
                    >
                        <span>Run duration</span>
                        <durationInput
                            v-model="runDurationInput"
                            :is-invalid="isRunDurationInvalid"
                        />
                    </template>
                    <label style="display: contents">
                        <span>Start date</span>
                        <input
                            type="datetime-local"
                            class="form-control"
                            step="1"
                            v-model="startTimestampInput"
                        >
                    </label>
                    <label
                        v-if="selectionModeInput === 'reaction'"
                        style="display: contents"
                    >
                        <span>Countdown</span>
                        <button
                            class="btn btn-secondary"
                            type="button"
                            :disabled="isRunDurationInvalid"
                            @click="insertCountdown"
                        >Insert countdown</button>
                    </label>
                    <label style="display: contents">
                        <span>Interval</span>
                        <durationInput
                            v-model="intervalInput"
                        />
                    </label>
                    <label style="display: contents">
                        <span>Duration</span>
                        <durationInput
                            v-model="durationInput"
                        />
                    </label>
                </div>
                <div
                    class="modal-footer"
                >
                    <button
                        class="btn btn-secondary"
                        type="button"
                        :disabled="isSaving"
                        @click="cancel"
                    >Cancel</button>
                    <button
                        class="btn btn-primary"
                        type="submit"
                        :disabled="isSaving"
                    >Save</button>
                </div>
            </fieldset></form></div></div></div>
        `
    }),
    StylePopup = defineComponent({
        props: [
            'item',
            'close',
            'setItemStyleId',
            'onStyleDeleted'
        ],
        data: () => ({
            isLoading: true,
            isSaving: false,
            isPreviewing: false,
            isPreviewShown: false,
            isDeletionConfirmationShown: false,
            styles: [],
            selectedId: undefined,
            draft: undefined,
            draftSnapshot: undefined,
            pendingAction: undefined,
            defaultImageUrls: {},
            previewUrl: undefined
        }),
        computed: {
            imageFields: () => IMAGE_FIELDS,
            acceptedImageTypes: () => ACCEPTED_IMAGE_TYPES.join(','),
            maxColors: () => MAX_COLORS,
            isDirty: function () {
                return !!this.draft
                    && (
                        JSON.stringify(getDraftFields(this.draft)) !== this.draftSnapshot
                        || Object.values(this.draft.images).some(({ file, isReset }) => file || isReset)
                    );
            }
        },
        methods: {
            isInUse: function (id) {
                const isStyleFound = this.styles.some(style => style.id === this.item.styleId);
                return id === 'default' ? !isStyleFound : id === this.item.styleId;
            },
            loadStyles: async function () {
                this.styles = (await this.apiClient('/styles')).data;
            },
            fetchImageUrl: async function (styleId, kind) {
                for(let attempt = 1; attempt <= 3; attempt++){
                    const [{ value: response }] = await Promise.allSettled([
                        this.apiClient.get(
                            `/styles/${styleId}/images/${kind}`,
                            { responseType: 'blob' }
                        )
                    ]);
                    if(response?.data instanceof Blob)
                        return URL.createObjectURL(response.data);
                    if(attempt < 3)
                        await new Promise(resolve => setTimeout(resolve, attempt * 500));
                }
                return null;
            },
            loadDefaultImages: async function () {
                await Promise.all(
                    IMAGE_FIELDS
                        .filter(({ kind }) => !(kind in this.defaultImageUrls) || this.defaultImageUrls[kind] === null)
                        .map(async ({ kind }) => {
                            this.defaultImageUrls[kind] = undefined;
                            this.defaultImageUrls[kind] = await this.fetchImageUrl('default', kind);
                        })
                );
            },
            hasCustomImage: function (kind) {
                const { file, isStored, isReset } = this.draft.images[kind];
                return !!file || isStored && !isReset;
            },
            getImageUrl: function (kind) {
                return this.hasCustomImage(kind) ? this.draft.images[kind].url : this.defaultImageUrls[kind];
            },
            revokeUrls: function () {
                for(const { url } of Object.values(this.draft?.images ?? {}))
                    if(url) URL.revokeObjectURL(url);
                this.closePreview();
            },
            guard: function (action) {
                if(this.isDirty)
                    this.pendingAction = action;
                else
                    action();
            },
            confirmPendingAction: function () {
                const action = this.pendingAction;
                this.pendingAction = undefined;
                action();
            },
            requestSelect: function (id) {
                if(id !== this.selectedId)
                    this.guard(() => this.select(id));
            },
            requestNew: function () {
                this.guard(this.startNew);
            },
            requestClose: function () {
                this.guard(this.close);
            },
            select: async function (id) {
                this.revokeUrls();
                this.isDeletionConfirmationShown = false;
                this.selectedId = id;
                const style = this.styles.find(style => style.id === id);
                this.draft = style && createStyleDraft(style);
                const { draft } = this;
                this.draftSnapshot = draft && JSON.stringify(getDraftFields(draft));
                if(!draft) return;
                await Promise.all([
                    this.loadDefaultImages(),
                    ...IMAGE_FIELDS
                        .filter(({ kind }) => draft.images[kind].isStored)
                        .map(async ({ kind }) => {
                            const url = await this.fetchImageUrl(draft.id, kind);
                            if(this.draft === draft)
                                draft.images[kind].url = url;
                            else if(url)
                                URL.revokeObjectURL(url);
                        })
                ]);
            },
            startNew: function () {
                this.revokeUrls();
                this.isDeletionConfirmationShown = false;
                this.selectedId = 'new';
                this.draft = createStyleDraft();
                this.draftSnapshot = JSON.stringify(getDraftFields(this.draft));
                this.loadDefaultImages();
            },
            onFileChange: function (kind, event) {
                const [file] = event.target.files;
                event.target.value = '';
                if(!file) return;
                if(!ACCEPTED_IMAGE_TYPES.includes(file.type))
                    return emitter.emit('toast', { body: 'Unsupported image type', type: 'danger' });
                if(file.size > MAX_IMAGE_SIZE)
                    return emitter.emit('toast', { body: 'Image is too large (10 MB max)', type: 'danger' });
                const image = this.draft.images[kind];
                if(image.url) URL.revokeObjectURL(image.url);
                Object.assign(image, {
                    file,
                    isReset: false,
                    url: URL.createObjectURL(file)
                });
            },
            resetImage: function (kind) {
                const image = this.draft.images[kind];
                if(image.url) URL.revokeObjectURL(image.url);
                Object.assign(image, {
                    file: undefined,
                    isReset: image.isStored,
                    url: undefined
                });
            },
            addColor: function () {
                this.draft.colors.push('#888888');
            },
            removeColor: function (index) {
                this.draft.colors.splice(index, 1);
            },
            save: async function () {
                this.isSaving = true;
                const
                    { draft } = this,
                    body = {
                        name: draft.name,
                        colors: draft.colors,
                        backgroundColor: draft.backgroundColor,
                        footerText: draft.footerText
                    },
                    [{ value: response, reason }] = await Promise.allSettled([
                        draft.id
                            ? this.apiClient.patch(`/styles/${draft.id}`, body)
                            : this.apiClient.post('/styles', body)
                    ]);
                if(reason){
                    this.isSaving = false;
                    return emitter.emit('toast', { body: getErrorMessage(reason), type: 'danger' });
                }
                const
                    styleId = response.data.id,
                    imageErrors = [];
                for(const { kind, label } of IMAGE_FIELDS){
                    const image = draft.images[kind];
                    const [{ reason }] = await Promise.allSettled([
                        image.file ? this.apiClient.put(
                            `/styles/${styleId}/images/${kind}`,
                            image.file,
                            { headers: { 'Content-Type': image.file.type } }
                        )
                        : image.isReset ? this.apiClient.delete(`/styles/${styleId}/images/${kind}`)
                                        : undefined
                    ]);
                    if(reason)
                        imageErrors.push(`${label}: ${getErrorMessage(reason)}`);
                }
                await this.loadStyles();
                await this.select(styleId);
                this.isSaving = false;
                if(imageErrors.length)
                    emitter.emit('toast', { body: `Style saved, but some images were not: ${imageErrors.join(', ')}`, type: 'danger' });
                else
                    emitter.emit('toast', { body: 'Style saved', type: 'success' });
            },
            preview: async function () {
                this.closePreview();
                this.isPreviewShown = true;
                this.isPreviewing = true;
                const
                    { draft } = this,
                    images = Object.fromEntries(
                        (
                            await Promise.all(
                                IMAGE_FIELDS.map(async ({ kind }) => {
                                    const { file, isReset } = draft.images[kind];
                                    return [
                                        kind,
                                        file ? { data: await readFileAsBase64(file) }
                                        : isReset ? { isReset }
                                                  : undefined
                                    ];
                                })
                            )
                        ).filter(([, change]) => change)
                    ),
                    [{ value: response, reason }] = await Promise.allSettled([
                        this.apiClient.post(
                            '/styles/preview',
                            {
                                id: draft.id,
                                ...getDraftFields(draft),
                                images
                            },
                            { responseType: 'blob' }
                        )
                    ]);
                this.isPreviewing = false;
                if(reason){
                    this.isPreviewShown = false;
                    return emitter.emit('toast', {
                        body: reason.response?.data instanceof Blob
                            ? await reason.response.data.text().then(text => JSON.parse(text).message).catch(() => getErrorMessage(reason))
                            : getErrorMessage(reason),
                        type: 'danger'
                    });
                }
                if(!(response.data instanceof Blob)){
                    this.isPreviewShown = false;
                    return emitter.emit('toast', { body: 'The preview could not be loaded, try again', type: 'danger' });
                }
                this.previewUrl = URL.createObjectURL(response.data);
            },
            closePreview: function () {
                this.isPreviewShown = false;
                if(this.previewUrl) URL.revokeObjectURL(this.previewUrl);
                this.previewUrl = undefined;
            },
            deleteStyle: async function () {
                this.isSaving = true;
                const { id } = this.draft;
                await this.apiClient.delete(`/styles/${id}`);
                this.onStyleDeleted(id);
                await this.loadStyles();
                await this.select(this.isInUse('default') ? 'default' : this.item.styleId);
                this.isSaving = false;
                emitter.emit('toast', { body: 'Style deleted', type: 'success' });
            },
            useStyle: async function (styleId) {
                await this.setItemStyleId(styleId);
                emitter.emit('toast', {
                    body: styleId ? 'Style applied to this item' : 'Default style applied to this item',
                    type: 'success'
                });
            }
        },
        mounted: async function () {
            await this.loadStyles();
            this.isLoading = false;
            await this.select(this.isInUse('default') ? 'default' : this.item.styleId);
        },
        beforeUnmount: function () {
            this.revokeUrls();
            for(const url of Object.values(this.defaultImageUrls))
                if(url) URL.revokeObjectURL(url);
        },
        //language=Vue
        template: `
            <div
                class="StylePopup modal"
                aria-modal="true"
                role="dialog"
            ><div
                class="modal-dialog modal-xl"
            ><div
                class="modal-content"
            >
                <div class="modal-header">
                    <h5
                        class="modal-title"
                    >Wheel styles for item #{{ item.id.slice(-5) }}</h5>
                    <button
                        class="btn-close"
                        aria-label="Close"
                        type="button"
                        @click="requestClose"
                    ></button>
                </div>
                <div class="modal-body">
                    <p
                        v-if="isLoading"
                        class="StylePopup__loading"
                    ><i
                        class="spinner-border"
                    ></i></p>
                    <div
                        v-else
                        class="StylePopup__body"
                    >
                        <nav
                            class="StylePopup__list"
                        >
                            <button
                                class="btn btn-primary"
                                type="button"
                                :disabled="isSaving"
                                @click="requestNew"
                            ><i
                                class="ph ph-plus"
                            ></i> New</button>
                            <div
                                class="StylePopup__list__items list-group"
                            >
                                <button
                                    class="StylePopup__list__item list-group-item list-group-item-action"
                                    :class="{ active: selectedId === 'default' }"
                                    type="button"
                                    :disabled="isSaving"
                                    @click="requestSelect('default')"
                                >
                                    <span>Default</span>
                                    <span
                                        v-if="isInUse('default')"
                                        class="badge text-bg-success"
                                    >In use</span>
                                </button>
                                <button
                                    v-for="style in styles"
                                    :key="style.id"
                                    class="StylePopup__list__item list-group-item list-group-item-action"
                                    :class="{ active: selectedId === style.id }"
                                    type="button"
                                    :disabled="isSaving"
                                    @click="requestSelect(style.id)"
                                >
                                    <span
                                        class="StylePopup__list__item__name"
                                    >{{ style.name }}</span>
                                    <span
                                        v-if="isInUse(style.id)"
                                        class="badge text-bg-success"
                                    >In use</span>
                                </button>
                                <button
                                    v-if="selectedId === 'new'"
                                    class="StylePopup__list__item list-group-item list-group-item-action active"
                                    type="button"
                                >
                                    <span
                                        class="StylePopup__list__item__name"
                                    >{{ draft.name || 'New style' }}</span>
                                </button>
                            </div>
                        </nav>
                        <section
                            class="StylePopup__editor"
                        >
                            <p
                                v-if="!selectedId"
                                class="text-body-secondary"
                            >Select a style or create a new one.</p>
                            <template
                                v-else-if="selectedId === 'default'"
                            >
                                <div
                                    class="StylePopup__editor__header"
                                >
                                    <h6>Default</h6>
                                    <button
                                        class="btn btn-sm"
                                        :class="isInUse('default') ? 'btn-success' : 'btn-primary'"
                                        type="button"
                                        :disabled="isInUse('default')"
                                        @click="useStyle(null)"
                                    >{{ isInUse('default') ? 'In use' : 'Use for this item' }}</button>
                                </div>
                                <p>The built-in brown wheel on a black background. It cannot be edited.</p>
                            </template>
                            <form
                                v-else
                                style="display: contents"
                                @submit.prevent="save"
                            ><fieldset
                                style="display: contents"
                                :disabled="isSaving"
                            >
                                <div
                                    class="StylePopup__editor__header"
                                >
                                    <h6>{{ draft.id ? 'Editing style' : 'Creating new style' }}</h6>
                                    <button
                                        v-if="draft.id"
                                        class="btn btn-sm"
                                        :class="isInUse(draft.id) ? 'btn-success' : 'btn-primary'"
                                        type="button"
                                        :disabled="isInUse(draft.id)"
                                        @click="useStyle(draft.id)"
                                    >{{ isInUse(draft.id) ? 'In use' : 'Use for this item' }}</button>
                                </div>
                                <label style="display: contents">
                                    <span>Name</span>
                                    <input
                                        class="form-control"
                                        required
                                        maxlength="50"
                                        placeholder="Spingiving 2026"
                                        v-model="draft.name"
                                    >
                                </label>
                                <span>Wedge colors</span>
                                <div
                                    class="StylePopup__colors"
                                >
                                    <div
                                        v-for="(color, index) in draft.colors"
                                        :key="index"
                                        class="StylePopup__colors__color"
                                    >
                                        <input
                                            class="form-control form-control-color"
                                            type="color"
                                            :aria-label="'Color ' + (index + 1)"
                                            v-model="draft.colors[index]"
                                        >
                                        <button
                                            class="btn btn-sm btn-secondary"
                                            type="button"
                                            aria-label="Remove color"
                                            :disabled="draft.colors.length === 1"
                                            @click="removeColor(index)"
                                        ><i
                                            class="ph ph-x"
                                        ></i></button>
                                    </div>
                                    <button
                                        class="btn btn-sm btn-secondary"
                                        type="button"
                                        :disabled="draft.colors.length >= maxColors"
                                        @click="addColor"
                                    ><i
                                        class="ph ph-plus"
                                    ></i> Add color</button>
                                </div>
                                <small
                                    class="text-body-secondary"
                                >Wedges use these colors in order, then start over.</small>
                                <label style="display: contents">
                                    <span>Background color</span>
                                    <input
                                        class="StylePopup__backgroundColor form-control form-control-color"
                                        type="color"
                                        v-model="draft.backgroundColor"
                                    >
                                </label>
                                <label style="display: contents">
                                    <span>Footer text</span>
                                    <input
                                        class="form-control"
                                        maxlength="100"
                                        placeholder="Leave empty to hide the footer"
                                        v-model="draft.footerText"
                                    >
                                </label>
                                <div
                                    class="StylePopup__images"
                                >
                                    <div
                                        v-for="{ kind, label, hint } in imageFields"
                                        :key="kind"
                                        class="StylePopup__image"
                                    >
                                        <span>{{ label }}</span>
                                        <div
                                            class="StylePopup__image__preview"
                                        >
                                            <img
                                                v-if="getImageUrl(kind)"
                                                :src="getImageUrl(kind)"
                                                :alt="label"
                                            >
                                            <small
                                                v-else-if="getImageUrl(kind) === null"
                                                class="text-body-secondary"
                                            >Preview unavailable</small>
                                        </div>
                                        <small
                                            class="text-body-secondary"
                                        >{{ hasCustomImage(kind) ? 'Custom image' : 'Default image' }}</small>
                                        <div
                                            class="StylePopup__image__actions"
                                        >
                                            <label
                                                class="btn btn-sm btn-secondary"
                                            >
                                                <i
                                                    class="ph ph-upload-simple"
                                                ></i> Upload
                                                <input
                                                    type="file"
                                                    hidden
                                                    :accept="acceptedImageTypes"
                                                    @change="onFileChange(kind, $event)"
                                                >
                                            </label>
                                            <button
                                                class="btn btn-sm btn-secondary"
                                                type="button"
                                                :disabled="!hasCustomImage(kind)"
                                                @click="resetImage(kind)"
                                            >Reset</button>
                                        </div>
                                        <small
                                            class="text-body-secondary"
                                        >{{ hint }}</small>
                                    </div>
                                </div>
                                <div
                                    v-if="isDeletionConfirmationShown"
                                    class="StylePopup__editor__footer"
                                >
                                    <span
                                        class="StylePopup__editor__footer__message"
                                    >Delete this style? Items using it go back to the default style.</span>
                                    <button
                                        class="btn btn-secondary"
                                        type="button"
                                        @click="isDeletionConfirmationShown = false"
                                    >No, cancel</button>
                                    <button
                                        class="btn btn-danger"
                                        type="button"
                                        @click="deleteStyle"
                                    >Yes, delete</button>
                                </div>
                                <div
                                    v-else
                                    class="StylePopup__editor__footer"
                                >
                                    <button
                                        v-if="draft.id"
                                        class="btn btn-danger"
                                        type="button"
                                        aria-label="Delete"
                                        @click="isDeletionConfirmationShown = true"
                                    ><i
                                        class="ph ph-trash"
                                    ></i></button>
                                    <span
                                        class="StylePopup__editor__footer__message"
                                    ></span>
                                    <button
                                        class="btn btn-secondary"
                                        type="button"
                                        title="Previews the style as currently edited"
                                        :disabled="isPreviewing"
                                        @click="preview"
                                    >
                                        <i
                                            v-if="isPreviewing"
                                            class="spinner-border spinner-border-sm"
                                        ></i>
                                        <template v-else>Preview</template>
                                    </button>
                                    <button
                                        class="btn btn-primary"
                                        type="submit"
                                    >Save</button>
                                </div>
                            </fieldset></form>
                        </section>
                    </div>
                </div>
            </div></div>
                <div
                    v-if="isPreviewShown"
                    class="StylePopup__nested StylePopup__nested--preview modal"
                    aria-modal="true"
                    role="dialog"
                ><div
                    class="modal-dialog modal-dialog-centered"
                ><div
                    class="modal-content"
                >
                    <div class="modal-header">
                        <h5
                            class="modal-title"
                        >Preview</h5>
                        <button
                            class="btn-close"
                            aria-label="Close"
                            type="button"
                            @click="closePreview"
                        ></button>
                    </div>
                    <div
                        class="StylePopup__preview modal-body"
                    >
                        <i
                            v-if="isPreviewing"
                            class="spinner-border"
                        ></i>
                        <img
                            v-else-if="previewUrl"
                            :src="previewUrl"
                            alt="Wheel preview"
                        >
                    </div>
                </div></div></div>
                <div
                    v-if="pendingAction"
                    class="StylePopup__nested modal"
                    aria-modal="true"
                    role="dialog"
                ><div
                    class="modal-dialog modal-dialog-centered"
                ><div
                    class="modal-content"
                >
                    <div class="modal-header">
                        <h5
                            class="modal-title"
                        >Unsaved changes</h5>
                    </div>
                    <div class="modal-body">
                        <p
                            style="margin: 0"
                        >This style has unsaved changes. Discard them?</p>
                    </div>
                    <div class="modal-footer">
                        <button
                            class="btn btn-secondary"
                            type="button"
                            @click="pendingAction = undefined"
                        >Keep editing</button>
                        <button
                            class="btn btn-danger"
                            type="button"
                            @click="confirmPendingAction"
                        >Discard changes</button>
                    </div>
                </div></div></div>
            </div>
        `
    }),
    Main = defineComponent({
        components: {
            EditItem,
            StylePopup
        },
        data: () => ({
            isLoading: true,
            schedule: [],
            itemToBeDeleted: undefined,
            editingItem: undefined,
            styleItemId: undefined
        }),
        computed: {
            emitter: () => emitter,
            humanize: () => humanize,
            dayjs: () => dayjs,
            styleItem: function () {
                return this.schedule.find(item => item.id === this.styleItemId);
            }
        },
        methods: {
            reloadSchedule: async function(){
                this.isLoading = true;
                this.schedule = (await this.apiClient('/schedule')).data;
                this.isLoading = false;
            },
            deleteItem: async function(item){
                await this.apiClient.delete(`/schedule/${item.id}`);
                this.emitter.emit(
                    'toast',
                    {
                        body: 'Item deleted',
                        type: 'success'
                    }
                );
                this.itemToBeDeleted = undefined;
                await this.reloadSchedule();
            },
            runItem: async function(item){
                await this.apiClient.post(`/schedule/${item.id}/run`);
                this.emitter.emit(
                    'toast',
                    {
                        body: 'Wheel spin started',
                        type: 'success'
                    }
                );
                await this.reloadSchedule();
            },
            setItemStyleId: async function (styleId) {
                await this.apiClient.patch(`/schedule/${this.styleItemId}`, { styleId });
                this.styleItem.styleId = styleId;
            },
            onStyleDeleted: function (styleId) {
                for(const item of this.schedule)
                    if(item.styleId === styleId)
                        item.styleId = null;
            },
            closeItemEdit: async function(editedData){
                if(editedData){
                    if(this.editingItem.id)
                        await this.apiClient.patch(`/schedule/${this.editingItem.id}`, editedData);
                    else
                        await this.apiClient.post('/schedule', editedData);
                    await this.reloadSchedule();
                }
                this.editingItem = undefined;
            }
        },
        mounted: async function(){
            await this.reloadSchedule();
        },
        //language=Vue
        template: `
            <main
                class="Main"
            >
                <p
                    v-if="isLoading"
                    class="Main__loading"
                ><i
                    class="spinner-border"
                ></i></p>
                <template v-else>
                    <div
                        class="Main__schedule--container"
                    ><table
                        class="Main__schedule table table-hover"
                    >
                        <thead
                            class="table-secondary"
                        ><tr
                            class="Main__schedule__header"
                        >
                            <th>#</th>
                            <th>Enabled</th>
                            <th>Content</th>
                            <th>Run duration</th>
                            <th>Start date</th>
                            <th>Interval</th>
                            <th>Duration</th>
                            <th>Last run date</th>
                            <th></th>
                        </tr></thead>
                        <tbody>
                            <tr
                                v-for="item in schedule"
                            >
                                <td>{{ item.id.slice(-5) }}</td>
                                <td><i
                                    class="ph"
                                    :class="item.isEnabled ? 'ph-check' : 'ph-x'"
                                ></i></td>
                                <td
                                    class="Main__schedule__item__content"
                                >{{ item.messageContent }}</td>
                                <td
                                    class="Main__schedule__item__runDuration"
                                >{{ item.runDuration && dayjs.duration(item.runDuration).valueOf() ? humanize(dayjs.duration(item.runDuration).valueOf()) : '-' }}</td>
                                <td
                                    class="Main__schedule__item__startDate"
                                    :title="item.startTimestamp ? dayjs(item.startTimestamp).format('dddd, MMMM D, YYYY hh:mm:ss A') : undefined"
                                >{{ dayjs(item.startTimestamp).format('lll') }}</td>
                                <td
                                    class="Main__schedule__item__interval"
                                >{{ item.interval && dayjs.duration(item.interval).valueOf() ? humanize(dayjs.duration(item.interval).valueOf()) : '-' }}</td>
                                <td
                                    class="Main__schedule__item__duration"
                                >{{ item.duration && dayjs.duration(item.duration).valueOf() ? humanize(dayjs.duration(item.duration).valueOf()) : '-' }}</td>
                                <td
                                    class="Main__schedule__item__lastRunDate"
                                    :title="item.lastRunStartTimestamp ? dayjs(item.lastRunStartTimestamp).format('dddd, MMMM D, YYYY hh:mm:ss A') : undefined"
                                >{{ item.lastRunStartTimestamp ? dayjs(item.lastRunStartTimestamp).format('lll') : '-' }}</td>
                                <td
                                    class="Main__schedule__item__actions"
                                >
                                    <span class="Main__schedule__item__actions__buttons">
                                        <button
                                            class="btn btn-secondary"
                                            aria-label="Run"
                                            @click="runItem(item)"
                                        ><i
                                            class="ph ph-play"
                                        ></i></button>
                                        <button
                                            class="btn btn-secondary"
                                            aria-label="Wheel style"
                                            @click="styleItemId = item.id"
                                        ><i
                                            class="ph ph-palette"
                                        ></i></button>
                                        <button
                                            class="btn btn-secondary"
                                            aria-label="Edit"
                                            @click="editingItem = item"
                                        ><i
                                            class="ph ph-pencil"
                                        ></i></button>
                                        <button
                                            class="btn btn-danger"
                                            aria-label="Delete"
                                            @click="itemToBeDeleted = item"
                                        ><i
                                            class="ph ph-trash"
                                        ></i></button>
                                    </span>
                                    <div
                                        v-if="itemToBeDeleted === item"
                                        class="Main__schedule__item__actions__deletionConfirmation popover bs-popover-bottom"
                                        data-popper-placement="bottom"
                                    >
                                        <div
                                            class="popover-arrow"
                                            style="position: absolute; right: 0; transform: translate(-15px, 2px);"
                                        ></div>
                                        <div
                                            class="popover-body"
                                        >
                                            <p>Are you sure you want to delete this item?</p>
                                            <div style="display: flex; justify-content: end; column-gap: 0.5rem">
                                                <button
                                                    class="btn btn-secondary"
                                                    @click="itemToBeDeleted = undefined"
                                                >No, cancel</button>
                                                <button
                                                    class="btn btn-danger"
                                                    @click="deleteItem(item)"
                                                >Yes, delete</button>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table></div>
                    <button
                        class="Main__add btn btn-primary"
                        aria-label="Add message"
                        @click="editingItem = {}"
                    ><i
                        class="ph ph-plus"
                    ></i></button>
                </template>
                <EditItem
                    v-if="editingItem"
                    :item="editingItem"
                    :cancel="() => closeItemEdit()"
                    :save="closeItemEdit"
                />
                <StylePopup
                    v-if="styleItem"
                    :item="styleItem"
                    :close="() => styleItemId = undefined"
                    :set-item-style-id="setItemStyleId"
                    :on-style-deleted="onStyleDeleted"
                />
            </main>
        `
    }),
    Header = defineComponent({
        props: [
            'apiKey',
            'setApiKey'
        ],
        data: function(){
            return {
                apiKeyInput: this.apiKey,
                isLoading: false
            };
        },
        computed: {
            emitter: () => emitter
        },
        methods: {
            toggleAuthentication: async function(){
                if(this.apiKey){
                    this.apiKeyInput = '';
                    await this.setApiKey();
                    this.emitter.emit(
                        'toast',
                        {
                            body: 'Logged out',
                        }
                    );
                }
                else {
                    this.isLoading = true;
                    if(await this.setApiKey(this.apiKeyInput)){
                        this.emitter.emit(
                            'toast',
                            {
                                body: 'Logged in',
                                type: 'success'
                            }
                        );
                    }
                    else {
                        this.apiKeyInput = '';
                        setTimeout(() => document.querySelector('.Header__form__input').focus(), 0);
                        this.emitter.emit(
                            'toast',
                            {
                                body: 'Invalid API key',
                                type: 'danger'
                            }
                        );
                    }
                    this.isLoading = false;
                }
            }
        },
        //language=Vue
        template: `
            <header
                style="display: contents"
            ><nav
                class="Header navbar"
            >
                <p
                    class="Header__heading navbar-brand"
                >Wheel Bot - Dashboard</p>
                <form
                    class="Header__form input-group"
                    @submit.prevent="toggleAuthentication"
                >
                    <input
                        class="Header__form__input form-control"
                        type="password"
                        placeholder="API key"
                        aria-label="API key"
                        v-model="apiKeyInput"
                        :disabled="isLoading || !!apiKey"
                    >
                    <button
                        class="btn text-nowrap"
                        :class="{ 'btn-primary': !apiKey, 'btn-secondary': !!apiKey }"
                        type="submit"
                        :disabled="isLoading"
                    >{{ apiKey ? 'Log out' : 'Log in' }}</button>
                </form>
            </nav></header>
        `
    }),
    ToastContainer = defineComponent({
        data: () => ({
            toasts: []
        }),
        computed: {
            emitter: () => emitter
        },
        methods: {
            removeToast: function(toast){
                this.toasts.splice(this.toasts.indexOf(toast), 1);
            }
        },
        mounted: function(){
            emitter.on('toast', async toast => {
                this.toasts.unshift(toast);
                if(toast.type === 'danger') return;
                await new Promise(resolve => setTimeout(resolve, 10000));
                this.removeToast(toast);
            });
        },
        //language=Vue
        template: `
            <ul
                class="ToastContainer toast-container"
            >
                <li
                    v-for="toast in toasts"
                    class="ToastContainer__toast toast show"
                    :class="'border-' + toast.type"
                    aria-atomic="true"
                >
                    <p class="ToastContainer__toast__header toast-header">
                        <span
                            class="ToastContainer__toast__header__title"
                        >{{
                            toast.title
                            ||
                            {
                                'danger': 'Error',
                                'success': 'Success'
                            }[toast.type] || 'Info'
                        }}</span>
                        <button
                            class="ToastContainer__toast__title__close btn-close"
                            aria-label="Close"
                            @click="removeToast(toast)"
                        ></button>
                    </p>
                    <p
                        class="ToastContainer__toast__body toast-body"
                    >{{ toast.body }}</p>
                </li>
            </ul>
        `
    }),
    app = createApp({
        components: {
            ToastContainer,
            Header,
            Main
        },
        data: () => ({
            apiKey: undefined
        }),
        methods: {
            createApiClient: function(apiKey){
                app.config.globalProperties.baseUrl = window.localStorage.getItem('wheel-bot:baseUrlOverride') || window.location.origin;
                return axios.create({
                    baseURL: new URL('/api', this.baseUrl).href,
                    headers: {
                        'Authorization': `Apikey ${apiKey}`
                    }
                });
            },
            setApiKey: async function(apiKey){
                if(!apiKey){
                    this.apiKey = undefined;
                    app.config.globalProperties.apiClient = undefined;
                    return window.localStorage.removeItem('wheel-bot:apiKey')
                }
                const
                    apiClient = this.createApiClient(apiKey),
                    { status } = await apiClient({
                        method: 'HEAD',
                        url: '/schedule',
                        validateStatus: status => [200, 401].includes(status)
                    });
                if(status === 401)
                    return false;
                this.apiKey = apiKey;
                app.config.globalProperties.apiClient = apiClient;
                window.localStorage.setItem('wheel-bot:apiKey', apiKey);
                return true;
            }
        },
        beforeMount: async function(){
            this.apiKey = window.localStorage.getItem('wheel-bot:apiKey');
            if(this.apiKey)
                app.config.globalProperties.apiClient = this.createApiClient(this.apiKey);
        },
        mounted: function(){
            emitter.on(
                'sentryCapturedError',
                error => {
                    emitter.emit(
                        'toast',
                        {
                            title: 'Error',
                            body: error.message || error.toString() || 'Unknown error',
                            type: 'danger'
                        }
                    );
                }
            );
        },
        //language=Vue
        template: `
            <ToastContainer />
            <Header
                :apiKey="apiKey"
                :setApiKey="setApiKey"
            />
            <Main
                v-if="apiClient"
            />
        `
    });

app.config.errorHandler = error => Sentry.captureException(error);
app.mount(document.body);