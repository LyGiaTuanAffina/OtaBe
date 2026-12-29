import { Matches } from 'class-validator';

// Id dạng bigint: số nguyên dương, không có số 0 ở đầu, tối đa 18 chữ số để
// không vượt giới hạn bigint của db
export const IsId = () =>
  Matches(/^[1-9]\d{0,17}$/, { message: '$property must be a valid id' });
