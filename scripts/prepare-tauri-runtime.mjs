import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 5)) {
  throw new Error(
    `Tauri desktop cần Node.js >= 22.5 để đóng gói runtime có node:sqlite. Phiên bản hiện tại: ${process.versions.node}`
  );
}

if (process.platform !== 'win32') {
  throw new Error(
    'Script này đang đóng gói bản Windows. Hãy chạy npm run tauri:build trên Windows để lấy node.exe phù hợp.'
  );
}

// Dùng seed-app.db sạch làm dữ liệu khởi tạo cho máy mới.
// Không đóng gói/sao chép app.db đang chạy vì DB đó có thể chứa tài khoản,
// nhân sự và dữ liệu chấm điểm thực tế của đơn vị.
const seedDatabasePath = join(process.cwd(), 'data', 'seed-app.db');
if (!existsSync(seedDatabasePath)) {
  throw new Error(
    'Không tìm thấy data/seed-app.db. Hãy tạo seed database chuẩn trước khi đóng gói.'
  );
}
const seedDatabase = new DatabaseSync(seedDatabasePath, { readOnly: true });
try {
  const criterionCount = Number(
    seedDatabase.prepare('SELECT COUNT(*) AS count FROM criteria').get()?.count ?? 0
  );
  const mainScore = Number(
    seedDatabase
      .prepare(
        "SELECT COALESCE(SUM(max_score), 0) AS total FROM criteria WHERE cat = 'Tiêu chí chính'"
      )
      .get()?.total ?? 0
  );
  if (criterionCount < 48 || mainScore !== 95) {
    throw new Error(
      `Seed database chưa đủ dữ liệu: ${criterionCount} tiêu chí, ${mainScore} điểm chính; yêu cầu tối thiểu 48 tiêu chí và 95 điểm.`
    );
  }
} finally {
  seedDatabase.close();
}

const destination = join(process.cwd(), 'src-tauri', 'binaries', 'node.exe');
mkdirSync(dirname(destination), { recursive: true });
copyFileSync(process.execPath, destination);
console.log(`Đã chuẩn bị Node.js ${process.versions.node} cho Tauri: ${destination}`);
