const RANDOM_SEED_MAX = 1125899906842624;
const KREA2_LAYER_WEIGHTS = "1.0,1.0,1.0,1.0,1.0,1.0,1.0,2.5,5.0,1.1,4.0,1.0";

export default class Krea2EditWorkflowBuilder {
    constructor(options = {}) {
        this.outputPrefix = options.outputPrefix || "goya_output";
        this.outputName = options.outputName || "goyai_easy_i2i";
    }

    _assetName(asset) {
        const name = String(asset?.name || "").trim();
        const subfolder = String(asset?.subfolder || "").trim().replace(/\\/g, "/");
        return subfolder ? `${subfolder}/${name}` : name;
    }

    build(params = {}, assets = {}, defaults = {}) {
        const promptText = String(params.prompt || defaults.prompt || "").trim();
        const negativeText = String(params.negativePrompt || defaults.negativePrompt || "");
        const model = String(params.generationModel || params.modelChoice || defaults.unetModel || "").trim();
        const clip = String(params.clipModel || defaults.clipModel || "").trim();
        const vae = String(params.vaeModel || defaults.vaeModel || "").trim();
        const primaryImage = this._assetName(assets.source);
        const secondaryImage = this._assetName(assets.reference);
        const width = Math.max(64, Math.round(Number(params.width || defaults.width || 1024) || 1024));
        const height = Math.max(64, Math.round(Number(params.height || defaults.height || 1024) || 1024));
        const rawSeed = Number(params.seed ?? defaults.seed);
        const seed = Number.isFinite(rawSeed) && rawSeed >= 0
            ? Math.floor(rawSeed)
            : Math.floor(Math.random() * RANDOM_SEED_MAX);

        if (!model) throw new Error("Krea 2 Image Edit: choose an installed Krea 2 model in Settings.");
        if (!clip) throw new Error("Krea 2 Image Edit: choose a compatible Qwen3-VL text encoder in Settings.");
        if (/qwen[\s._\\/-]*3[\s._\\/-]*vl[\s._\\/-]*8[\s._-]*b|qwen3vl[\s._\\/-]*8[\s._-]*b/i.test(clip)) {
            throw new Error("Krea 2 Image Edit requires Qwen3-VL 4B. The selected Qwen3-VL 8B encoder is incompatible.");
        }
        if (!vae) throw new Error("Krea 2 Image Edit: choose a compatible VAE in Settings.");
        if (!primaryImage) throw new Error("Krea 2 Image Edit: import an image into the canvas first.");

        const graph = {};
        let nextId = 1;
        const id = () => String(nextId++);

        const modelId = id();
        graph[modelId] = /\.gguf$/i.test(model)
            ? { class_type: "UnetLoaderGGUF", inputs: { unet_name: model } }
            : { class_type: "UNETLoader", inputs: { unet_name: model, weight_dtype: "default" } };
        const clipId = id();
        graph[clipId] = {
            class_type: "CLIPLoader",
            inputs: { clip_name: clip, type: "krea2", device: "default" },
        };
        const vaeId = id();
        graph[vaeId] = { class_type: "VAELoader", inputs: { vae_name: vae } };

        let modelOut = [modelId, 0];
        let clipOut = [clipId, 0];
        const addLora = (enabled, name, strength) => {
            const loraName = enabled ? String(name || "").trim() : "";
            if (!loraName) return;
            const loraId = id();
            const weight = Number(strength);
            graph[loraId] = {
                class_type: "LoraLoader",
                inputs: {
                    model: modelOut,
                    clip: clipOut,
                    lora_name: loraName,
                    strength_model: Number.isFinite(weight) ? weight : 1,
                    strength_clip: Number.isFinite(weight) ? weight : 1,
                },
            };
            modelOut = [loraId, 0];
            clipOut = [loraId, 1];
        };
        addLora(params.lora1Enabled, params.lora1Model, params.lora1Strength);
        addLora(params.lora2Enabled, params.lora2Model, params.lora2Strength);

        const primaryLoadId = id();
        graph[primaryLoadId] = { class_type: "LoadImage", inputs: { image: primaryImage, upload: "image" } };
        const primaryScaleId = id();
        graph[primaryScaleId] = {
            class_type: "ImageScale",
            inputs: {
                image: [primaryLoadId, 0],
                upscale_method: "lanczos",
                width,
                height,
                crop: "center",
            },
        };
        const primaryKontextId = id();
        graph[primaryKontextId] = { class_type: "FluxKontextImageScale", inputs: { image: [primaryScaleId, 0] } };
        const primaryEncodeId = id();
        graph[primaryEncodeId] = {
            class_type: "VAEEncode",
            inputs: { pixels: [primaryKontextId, 0], vae: [vaeId, 0] },
        };

        let secondaryImageOut = null;
        let secondaryLatentOut = null;
        if (secondaryImage) {
            const secondaryLoadId = id();
            graph[secondaryLoadId] = { class_type: "LoadImage", inputs: { image: secondaryImage, upload: "image" } };
            secondaryImageOut = [secondaryLoadId, 0];
            const secondaryEncodeId = id();
            graph[secondaryEncodeId] = {
                class_type: "VAEEncode",
                inputs: { pixels: secondaryImageOut, vae: [vaeId, 0] },
            };
            secondaryLatentOut = [secondaryEncodeId, 0];
        }

        const patchId = id();
        graph[patchId] = {
            class_type: "Krea2EditModelPatch",
            inputs: {
                model: modelOut,
                source_latent: [primaryEncodeId, 0],
                ref_boost: 1,
                ref_boost_a: 1,
                fit_mode: "fit",
                vae: [vaeId, 0],
                source_image: [primaryKontextId, 0],
                ...(secondaryLatentOut ? { source_latent_b: secondaryLatentOut } : {}),
                ...(secondaryImageOut ? { source_image_b: secondaryImageOut } : {}),
            },
        };

        const positiveId = id();
        graph[positiveId] = {
            class_type: "Krea2EditGroundedEncode",
            inputs: {
                clip: clipOut,
                prompt: promptText,
                image: [primaryKontextId, 0],
                grounding_px: 768,
                system_prompt: "",
                ...(secondaryImageOut ? { image_b: secondaryImageOut } : {}),
            },
        };
        const rebalanceId = id();
        graph[rebalanceId] = {
            class_type: "ConditioningKrea2Rebalance",
            inputs: {
                conditioning: [positiveId, 0],
                multiplier: 4,
                per_layer_weights: KREA2_LAYER_WEIGHTS,
            },
        };
        const negativeId = id();
        graph[negativeId] = {
            class_type: "Krea2EditGroundedEncode",
            inputs: {
                clip: clipOut,
                prompt: negativeText,
                image: [primaryKontextId, 0],
                grounding_px: 768,
                system_prompt: "",
                ...(secondaryImageOut ? { image_b: secondaryImageOut } : {}),
            },
        };

        const sizeId = id();
        graph[sizeId] = { class_type: "GetImageSize", inputs: { image: [primaryKontextId, 0] } };
        const latentId = id();
        graph[latentId] = {
            class_type: "EmptySD3LatentImage",
            inputs: { width: [sizeId, 0], height: [sizeId, 1], batch_size: 1 },
        };
        const samplerId = id();
        graph[samplerId] = {
            class_type: "ClownsharKSampler_Beta",
            inputs: {
                model: [patchId, 0],
                positive: [rebalanceId, 0],
                negative: [negativeId, 0],
                latent_image: [latentId, 0],
                eta: 0.5,
                sampler_name: "exponential/ddim",
                scheduler: "beta57",
                steps: 8,
                steps_to_run: -1,
                denoise: 1,
                cfg: 1,
                seed,
                sampler_mode: "standard",
                bongmath: true,
            },
        };
        const decodeId = id();
        graph[decodeId] = {
            class_type: "VAEDecode",
            inputs: { samples: [samplerId, 0], vae: [vaeId, 0] },
        };
        const saveId = id();
        graph[saveId] = {
            class_type: "SaveImage",
            inputs: { images: [decodeId, 0], filename_prefix: `${this.outputPrefix}/${this.outputName}` },
        };

        return {
            prompt: graph,
            meta: {
                mode: "i2i",
                template: "krea2",
                workflow: "krea2_image_edit_single_multi_builtin",
                referenceCount: secondaryImage ? 2 : 1,
                width,
                height,
                seed,
            },
        };
    }
}
