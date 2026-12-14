import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  // ==========================================
  // CONTROLLER METHODS
  // ==========================================

  // GET /
  getHello(): string {
    return 'Hello World!';
  }

  // ==========================================
  // CROSS-MODULE METHODS
  // ==========================================

  // ==========================================
  // PRIVATE HELPER METHODS
  // ==========================================
}
