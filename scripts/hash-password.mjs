// Gera o hash da senha do admin para a variável ADMIN_PASS_HASH. Uso: PM_PASSWORD='...' node scripts/hash-password.mjs
import { hashPassword } from '../server/auth.mjs'

const pw = process.env.PM_PASSWORD
if (!pw) { console.error('defina PM_PASSWORD com a senha'); process.exit(1) }
console.log(await hashPassword(pw))
