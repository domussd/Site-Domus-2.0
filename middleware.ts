import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // opengraph-image fica na raiz e não tem extensão: sem a exceção, o middleware a reescreve e ela vira 404.
  matcher: ['/((?!api|_next|opengraph-image|.*\\..*).*)'],
};
