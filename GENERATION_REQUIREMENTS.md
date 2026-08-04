# goyAIcanvas Generation Requirements

This document covers the runtime requirements for goyAIcanvas EASY and the matching generation templates ported to goyAIcanvas Advanced.

## General setup

- A current ComfyUI installation is required.
- Models are discovered from the standard ComfyUI model folders and from paths declared in `extra_model_paths.yaml`.
- No local model filename is hardcoded by goyAIcanvas. Select installed models in **Settings**.
- Restart ComfyUI after installing Python custom nodes or adding new model directories. Refresh the browser after the backend is ready.
- Generated images are written to the dedicated goyAIcanvas output subfolder.

## Flux.2 Klein Image Edit

Used by Image to Image and Draw when **Flux.2 Klein** is selected.

Required assets:

- A compatible Flux.2 Klein diffusion model.
- A compatible Flux.2 text encoder.
- A compatible VAE.

Required ComfyUI support:

- `ReferenceLatent`
- `EmptyFlux2LatentImage`
- `Flux2Scheduler`
- Standard image, VAE, conditioning, sampler, and save nodes.
- ComfyUI-GGUF is required only when a GGUF diffusion model is selected.

Reference behavior:

- Main canvas only: a single-image edit is generated.
- Main canvas plus the optional **Reference Image** placeholder: two reference latents are concatenated in order, canvas first and reference second.
- The prompt should describe the relationship explicitly, for example: `Place the subject from image 2 in the environment from image 1`.

## Krea 2 Text to Image

Required assets:

- A compatible Krea 2 diffusion model.
- A Qwen3-VL 4B text encoder with its vision tower. Qwen3-VL 8B is not compatible with Krea 2 conditioning.
- A compatible VAE.

The bundled `IAMCCS_Krea2-redhead` node is part of goyAIcanvas. The optional refinement toggle runs the second pass; when enabled, both pass 1 and pass 2 are saved and used by Compare.

## Krea 2 Image Edit

Used by Image to Image when **Krea 2** is selected.

Required custom nodes:

- `comfyui-krea2edit`, providing `Krea2EditModelPatch` and `Krea2EditGroundedEncode`.
- `ComfyUI-Conditioning-Rebalance`, providing `ConditioningKrea2Rebalance`.
- `RES4LYF`, providing `ClownsharKSampler_Beta`.
- ComfyUI-GGUF only when a GGUF diffusion model is selected.

Required assets:

- A compatible Krea 2 diffusion model.
- A Qwen3-VL 4B text encoder with vision support. Krea 2 requires its 12-layer `12 x 2560` conditioning stack; Qwen3-VL 8B produces an incompatible conditioning shape.
- A compatible VAE.
- A Krea 2 image-edit identity LoRA compatible with the selected model. Enable it in the goyAIcanvas LoRA stack. The source workflow uses `krea2_identity_edit_v1.safetensors` as its reference identity LoRA, but goyAIcanvas does not force this filename.

Reference behavior:

- Main canvas only: the Krea 2 single-reference branch is built.
- Main canvas plus the optional **Reference Image** placeholder: the Krea 2 multi-reference branch is built, with the canvas as `image` and the placeholder as `image_b`.
- Canvas dimensions drive the primary edit target. The optional reference keeps its own source geometry for identity and semantic grounding.

The runtime builder preserves the generative core of the supplied workflow while excluding UI-only nodes such as labels, primitive text widgets, resolution selectors, and rgthree LoRA widgets.

## Inpaint

Required assets:

- The Flux.2 Klein model, text encoder, and VAE selected in Settings.

Required custom nodes:

- `comfyui-inpaint-cropandstitch`, providing `InpaintCropImproved` and `InpaintStitchImproved`.

`FluxKVCache` and the remaining conditioning, image, VAE, and sampler nodes are supplied by current ComfyUI builds.

## Outpaint

Outpaint uses the Flux.2 Klein model, text encoder, and VAE selected in Settings. Its source and mask are prepared by the goyAIcanvas canvas runtime; the generation graph uses current ComfyUI Flux.2 conditioning and masked-latent nodes.

## Z-Image Text to Image

Required assets:

- A compatible Z-Image diffusion model.
- A compatible Lumina 2 text encoder.
- A compatible VAE.

The template uses standard ComfyUI model, conditioning, latent, sampler, decode, and save nodes.

## SeedVR2 Upscale

Required custom node:

- `seedvr2_videoupscaler`, providing the SeedVR2 model loader, VAE loader, and upscaler nodes.

Required assets:

- A compatible SeedVR2 DiT model.
- A compatible SeedVR2 VAE.

## Licensing note

Model and LoRA licenses are independent from the goyAIcanvas code license. Confirm the original license of every selected model before commercial use, especially non-commercial or research-only Krea 2, Flux, and community fine-tuned assets.
