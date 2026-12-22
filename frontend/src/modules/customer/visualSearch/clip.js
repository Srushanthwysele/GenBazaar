import { MODEL, normalize, palette } from "./similarity.js";

export async function loadEncoder(runtime, source = MODEL, progress_callback) {
  const { AutoProcessor, CLIPVisionModelWithProjection, RawImage } = runtime;
  const processor = await AutoProcessor.from_pretrained(source);
  const model = await CLIPVisionModelWithProjection.from_pretrained(source, {
    dtype: "q8", progress_callback, session_options: { intraOpNumThreads: 2 },
  });
  return async input => {
    const image = (await RawImage.read(input)).rgb();
    const colour = palette(image);
    if (!colour) return { colour: null };
    const inputs = await processor(image);
    const { image_embeds } = await model(inputs);
    return { vector: normalize(image_embeds.data), colour };
  };
}
