// Verinin sunucudan ne sıklıkla sorulacağı (polling). Tek yerden ayarlanır.
// Hoca 1 ila 5 dakikanın yeterli olduğunu söyledi; varsayılan 60 sn.
// Değiştirmek için .env.production içinde VITE_YOKLAMA_SN verilir (örn. 300 = 5 dakika),
// geliştirirken hızlı geri bildirim için proje klasöründeki .env.local dosyasına  VITE_YOKLAMA_SN=4  yazılır.
//
// Kullanıcı kendi yaptığı değişiklikten sonra (durum, duyuru, mesaj, ayar kaydı) veri hemen
// yenilenir; sekmeye geri dönünce de hemen yenilenir. Bekleme yalnızca başkasının yaptığı
// değişikliğin (örn. hoca panelden durum seçince kapı ekranının) görünmesi içindir.
const ortamSn = Number(import.meta.env.VITE_YOKLAMA_SN)
export const YOKLAMA_MS = (Number.isFinite(ortamSn) && ortamSn >= 1 ? ortamSn : 60) * 1000
