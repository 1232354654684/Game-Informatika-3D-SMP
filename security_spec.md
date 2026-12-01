# Spesifikasi Keamanan Firestore — InfoVerse SMP (Fase 1)

## 1. Invarian Data
1. Dokumen `classes/{classCode}` hanya boleh dibuat, diubah, atau dihapus oleh guru yang login dengan Google (`email_verified == true` dan bukan `anonymous`) serta `teacherUid == request.auth.uid`.
2. Kode kelas (`classCode`) wajib 6 karakter huruf besar & angka tanpa karakter mirip (`O, 0, I, 1, L`).
3. Dokumen `classes/{classCode}/members/{memberUid}` hanya boleh dibuat oleh `request.auth.uid == memberUid` ketika kelas berstatus `"open"`, dan hanya boleh diperbarui oleh pemilik `memberUid` yang masih terdaftar sebagai anggota kelas tersebut.
4. XP dan level siswa pada `members/{memberUid}` tidak boleh berkurang, dan kenaikan XP per pembaruan dibatasi maksimal `+600` XP (untuk mencegah manipulasi nilai ekstrem dari klien).
5. Siswa hanya boleh membaca daftar `members` di kelas tempat `request.auth.uid` terdaftar sebagai anggota. Guru pemilik kelas berhak membaca daftar anggota, menghapus anggota, serta membaca `questionStats`.
6. Semua akses di luar jalur di atas ditolak secara default (`allow read, write: if false`).

## 2. Skenario Uji Penetrasi ("Dirty Dozen")
1. **Unauthenticated Read/Write**: Klien tanpa auth mencoba membaca `classes/AB34CD` -> `PERMISSION_DENIED`.
2. **Anonymous Create Class**: Siswa anonim mencoba membuat dokumen `classes/AB34CD` -> `PERMISSION_DENIED`.
3. **Class Hijack**: Guru B mencoba mengubah atau menghapus `classes/AB34CD` milik Guru A -> `PERMISSION_DENIED`.
4. **Invalid Class Code**: Guru mencoba membuat kelas dengan ID `123` atau `O0I1L2` -> `PERMISSION_DENIED`.
5. **Join Closed Class**: Siswa mencoba membuat `members/{uid}` di kelas dengan `status == "closed"` -> `PERMISSION_DENIED`.
6. **Impersonation Write**: Siswa A mencoba membuat/mengubah `members/{uidB}` milik Siswa B -> `PERMISSION_DENIED`.
7. **XP Inflation Attack**: Siswa menaikkan `xp` dari `100` menjadi `999999` dalam satu kali update -> `PERMISSION_DENIED`.
8. **XP Rollback Attack**: Siswa menurunkan `xp` dari `300` menjadi `100` -> `PERMISSION_DENIED`.
9. **Shadow Field Injection**: Siswa mengirim field tambahan `isAdmin: true` di dokumen `members/{uid}` -> `PERMISSION_DENIED`.
10. **Cross-Class Snooping**: Siswa di kelas A mencoba membaca `classes/KELASB/members` -> `PERMISSION_DENIED`.
11. **Student Reads QuestionStats**: Siswa mencoba membaca `classes/{classCode}/questionStats` -> `PERMISSION_DENIED`.
12. **Student Deletes Peer**: Siswa A mencoba menghapus `members/{uidB}` -> `PERMISSION_DENIED`.
