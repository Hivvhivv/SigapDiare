import { describe, expect, it } from "vitest";
import { isAllowedPushEndpoint, parsePushSubscription } from "./push";

const keys = { p256dh: "B".repeat(87), auth: "a1_-".repeat(5) + "xy" };
const sub = (endpoint: string) => ({ endpoint, expirationTime: null, keys });

describe("isAllowedPushEndpoint", () => {
  it("menerima layanan push resmi", () => {
    for (const endpoint of [
      "https://fcm.googleapis.com/fcm/send/abc:def",
      "https://updates.push.services.mozilla.com/wpush/v2/abc",
      "https://web.push.apple.com/QGx",
      "https://wns2-sg2p.notify.windows.com/w/?token=abc",
    ]) {
      expect(isAllowedPushEndpoint(endpoint), endpoint).toBe(true);
    }
  });

  it("menolak host lain, http, port, kredensial, dan host yang hanya mirip", () => {
    for (const endpoint of [
      "https://localhost/push",
      "https://169.254.169.254/latest/meta-data",
      "http://fcm.googleapis.com/fcm/send/abc",
      "https://fcm.googleapis.com:8443/fcm/send/abc",
      "https://user:pass@fcm.googleapis.com/fcm/send/abc",
      "https://evilfcm.googleapis.com.attacker.example/x",
      "https://notfcm.googleapis.com.evil.com/x",
      "bukan url",
    ]) {
      expect(isAllowedPushEndpoint(endpoint), endpoint).toBe(false);
    }
  });
});

describe("parsePushSubscription", () => {
  it("mengambil endpoint dan kunci dari langganan browser", () => {
    expect(parsePushSubscription(sub("https://fcm.googleapis.com/fcm/send/abc"))).toEqual({
      endpoint: "https://fcm.googleapis.com/fcm/send/abc",
      p256dh: keys.p256dh,
      auth: keys.auth,
    });
  });

  it("menolak bentuk yang tidak lengkap atau kunci yang tidak valid", () => {
    expect(parsePushSubscription(null)).toBeNull();
    expect(parsePushSubscription({ endpoint: "https://fcm.googleapis.com/x" })).toBeNull();
    expect(parsePushSubscription({ ...sub("https://fcm.googleapis.com/x"), keys: { p256dh: "<script>", auth: keys.auth } })).toBeNull();
    expect(parsePushSubscription(sub("https://attacker.example/x"))).toBeNull();
  });
});
