import { BadRequestException } from '@nestjs/common';
import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validate } from 'class-validator';

/**
 * Parses the JSON string sent in a multipart "data" field into a DTO and
 * validates it. The global ValidationPipe cannot do this because the field
 * arrives as a string.
 */
export async function parseMultipartJson<T extends object>(
  dtoClass: ClassConstructor<T>,
  rawData: string | undefined,
): Promise<T> {
  if (!rawData) {
    throw new BadRequestException('Missing application data');
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawData);
  } catch {
    throw new BadRequestException('Invalid JSON in "data" field');
  }

  const dto = plainToInstance(dtoClass, parsedBody);
  const errors = await validate(dto);

  if (errors.length > 0) {
    throw new BadRequestException(
      errors.flatMap((e) => Object.values(e.constraints ?? {})),
    );
  }

  return dto;
}
