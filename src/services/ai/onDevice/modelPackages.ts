/** Audited metadata only. Weights are never bundled or downloaded at module import. */
export interface ModelPackage {
  id: string;
  profileId: string;
  name: string;
  languages: readonly string[];
  revision: string;
  bytes: number;
  sha256: string;
  url: string;
  license: string;
  sourceUrl: string;
}

export const MODEL_PACKAGES: readonly ModelPackage[] = [
  {
    id: 'smollm2-135m-q8',
    profileId: 'smollm2-135m',
    name: 'SmolLM2 135M · Q8 · English',
    languages: ['en'],
    revision: '09816acd5d99df7be770d85ea30822623dab342c',
    bytes: 144811360,
    sha256: '5a1395716f7913741cc51d98581b9b1228d80987a9f7d3664106742eb06bba83',
    url: 'https://huggingface.co/bartowski/SmolLM2-135M-Instruct-GGUF/resolve/09816acd5d99df7be770d85ea30822623dab342c/SmolLM2-135M-Instruct-Q8_0.gguf',
    license: 'Apache-2.0',
    sourceUrl: 'https://huggingface.co/bartowski/SmolLM2-135M-Instruct-GGUF',
  },
  {
    id: 'qwen3-0.6b-q8',
    profileId: 'qwen3-0.6b',
    name: 'Qwen3 0.6B · Q8 · multilingual',
    languages: ['vi', 'en'],
    revision: '23749fefcc72300e3a2ad315e1317431b06b590a',
    bytes: 639446688,
    sha256: '9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031',
    url: 'https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/23749fefcc72300e3a2ad315e1317431b06b590a/Qwen3-0.6B-Q8_0.gguf',
    license: 'Apache-2.0',
    sourceUrl: 'https://huggingface.co/Qwen/Qwen3-0.6B-GGUF',
  },
];

export function getModelPackage(id: string): ModelPackage {
  const model = MODEL_PACKAGES.find(item => item.id === id);
  if (!model) throw new Error('unknownModel');
  return model;
}

export function modelFileName(model: ModelPackage) {
  return `${model.id}-${model.revision}.gguf`;
}
