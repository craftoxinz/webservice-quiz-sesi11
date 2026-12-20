import { BadRequestException } from '@nestjs/common';
import { ParseObjectIdPipe } from './parse-object-id.pipe.js';

describe('ParseObjectIdPipe', () => {
  const pipe = new ParseObjectIdPipe();

  it('returns the value when given a valid MongoDB ObjectId', () => {
    const validId = '507f1f77bcf86cd799439011';
    expect(pipe.transform(validId)).toBe(validId);
  });

  it('throws BadRequestException for an invalid ObjectId', () => {
    expect(() => pipe.transform('not-an-object-id')).toThrow(
      BadRequestException,
    );
  });
});
