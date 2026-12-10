import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

/** Traduce errores de restricciones de PostgreSQL (última defensa) a códigos HTTP coherentes. */
@Catch(QueryFailedError)
export class DbExceptionFilter implements ExceptionFilter {
  catch(e: QueryFailedError & { driverError?: { code?: string } }, host: ArgumentsHost) {
    const code = e.driverError?.code;
    const map: Record<string, [number, string, string]> = {
      '23505': [HttpStatus.CONFLICT, 'Conflict', 'Ya existe un registro con esos datos.'],
      '23503': [HttpStatus.CONFLICT, 'Conflict', 'La operación viola una relación entre registros (p. ej. responsable que no es integrante).'],
      '23514': [HttpStatus.BAD_REQUEST, 'Bad Request', 'Los datos no cumplen una restricción de la base de datos.'],
      '22007': [HttpStatus.BAD_REQUEST, 'Bad Request', 'Fecha inválida.'],
      '22008': [HttpStatus.BAD_REQUEST, 'Bad Request', 'Fecha inválida.'],
    };
    const [statusCode, error, message] = map[code ?? ''] ?? [HttpStatus.INTERNAL_SERVER_ERROR, 'Internal Server Error', 'Error interno del servidor.'];
    host.switchToHttp().getResponse().status(statusCode).json({ statusCode, message, error });
  }
}
