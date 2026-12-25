import { z } from 'zod';

export interface JsonSchema {
  type?: string | string[];
  enum?: string[];
  items?: JsonSchema;
  anyOf?: JsonSchema[];
  additionalProperties?: boolean;
  required?: string[];
  properties?: Record<string, JsonSchema>;
}

export function toJsonSchema(schema: z.ZodTypeAny): JsonSchema {
  const def = schema._def as { typeName: z.ZodFirstPartyTypeKind };
  switch (def.typeName) {
    case z.ZodFirstPartyTypeKind.ZodCatch:
      return toJsonSchema((schema as z.ZodCatch<z.ZodTypeAny>)._def.innerType);
    case z.ZodFirstPartyTypeKind.ZodString:
      return { type: 'string' };
    case z.ZodFirstPartyTypeKind.ZodNumber:
      return { type: 'number' };
    case z.ZodFirstPartyTypeKind.ZodBoolean:
      return { type: 'boolean' };
    case z.ZodFirstPartyTypeKind.ZodEnum:
      return { type: 'string', enum: [...(schema as z.ZodEnum<[string, ...string[]]>).options] };
    case z.ZodFirstPartyTypeKind.ZodArray:
      return { type: 'array', items: toJsonSchema((schema as z.ZodArray<z.ZodTypeAny>).element) };
    case z.ZodFirstPartyTypeKind.ZodNullable: {
      const inner = toJsonSchema((schema as z.ZodNullable<z.ZodTypeAny>).unwrap());
      const keys = Object.keys(inner);
      return keys.length === 1 && typeof inner.type === 'string'
        ? { type: [inner.type, 'null'] }
        : { anyOf: [inner, { type: 'null' }] };
    }
    case z.ZodFirstPartyTypeKind.ZodObject: {
      const shape = (schema as z.AnyZodObject).shape as Record<string, z.ZodTypeAny>;
      const properties: Record<string, JsonSchema> = {};
      for (const [key, value] of Object.entries(shape)) properties[key] = toJsonSchema(value);
      return { type: 'object', additionalProperties: false, required: Object.keys(shape), properties };
    }
    default:
      throw new Error(`toJsonSchema: unsupported zod type ${String(def.typeName)}`);
  }
}
