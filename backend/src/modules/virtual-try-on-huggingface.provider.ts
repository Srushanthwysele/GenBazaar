import { Client, handle_file } from '@gradio/client';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type HuggingFaceTryOnInput = {
  personBuffer: Buffer;
  personMime: string;
  garmentUrl: string;
  garmentBuffer?: Buffer;
  garmentMime?: string;
  productName: string;
  productCategory: string;
};

function categoryForProduct(productName: string, productCategory: string): 'tops' | 'bottoms' | 'one-pieces' {
  const text = `${productName} ${productCategory}`.toLowerCase();
  if (/dress|gown|jumpsuit|romper|one[- ]piece|lehenga|saree|sari|salwar|kurti|kurta/.test(text)) return 'one-pieces';
  if (/jeans?|trouser|pants?|shorts?|skirt|chinos?|leggings?|bottom/.test(text)) return 'bottoms';
  return 'tops';
}

@Injectable()
export class HuggingFaceTryOnProvider {
  constructor(private readonly config: ConfigService) {}

  async generate(input: HuggingFaceTryOnInput): Promise<{ dataUri: string; providerPredictionId: string }> {
    const token = this.config.get<string>('HF_TOKEN', '').trim();
    if (!token) throw new ServiceUnavailableException('Hugging Face credentials are not configured.');

    let garmentReference: unknown;
    if (input.garmentBuffer) {
      garmentReference = handle_file(input.garmentBuffer);
    } else {
      garmentReference = handle_file(input.garmentUrl);
    }

    try {
      const client = await Client.connect('fashn-ai/fashn-vton-1.5', { token });
      const person = handle_file(input.personBuffer);
      const result = await client.predict('/try_on', {
        person_image: person,
        garment_image: garmentReference,
        category: categoryForProduct(input.productName, input.productCategory),
        garment_photo_type: 'flat-lay',
        num_timesteps: 30,
        guidance_scale: 1.5,
        seed: 42,
        segmentation_free: true,
      });

      const generated = (result.data as unknown[] | undefined)?.[0];
      const url = typeof generated === 'string'
        ? generated
        : (generated as { url?: string; path?: string })?.url || (generated as { url?: string; path?: string })?.path;
      if (!url) throw new Error('The Hugging Face Space returned no generated image.');

      const generatedUrl = url.startsWith('http') ? url : new URL(url, 'https://fashn-ai-fashn-vton-1-5.hf.space').toString();
      const imageResponse = await fetch(generatedUrl, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(60_000),
      });
      if (!imageResponse.ok) throw new Error(`Generated image download failed (${imageResponse.status}).`);
      const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
      const mime = imageResponse.headers.get('content-type')?.startsWith('image/') ? imageResponse.headers.get('content-type')! : 'image/jpeg';
      return {
        dataUri: `data:${mime};base64,${imageBuffer.toString('base64')}`,
        providerPredictionId: `hf-${Date.now()}`,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (/quota|limit|gpu/i.test(message)) {
        throw new ServiceUnavailableException('Hugging Face GPU quota or queue capacity is unavailable. Please retry later.');
      }
      if (/timeout|timed out/i.test(message)) {
        throw new ServiceUnavailableException('Hugging Face generation timed out. Please retry.');
      }
      throw new ServiceUnavailableException('Hugging Face try-on generation failed. Please retry later.');
    }
  }
}
