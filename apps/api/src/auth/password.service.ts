import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

@Injectable()
export class PasswordService {
  private readonly argon2Options = {
    type: argon2.argon2id,
    memoryCost: 65_536,
    timeCost: 3,
    parallelism: 4,
  };

  private readonly dummyHashPromise = argon2.hash(
    'borex-dummy-password',
    this.argon2Options,
  );

  async hash(password: string): Promise<string> {
    return argon2.hash(password, this.argon2Options);
  }

  async verify(password: string, hash: string): Promise<boolean> {
    return argon2.verify(hash, password);
  }

  async verifyDummy(password: string): Promise<boolean> {
    return argon2.verify(await this.dummyHashPromise, password);
  }
}
