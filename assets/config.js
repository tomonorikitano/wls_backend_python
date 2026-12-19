// 元のアプリと同じ接続先を引用符の中に設定してください。
// 未設定のままならサンプルで動作し、回答は送信しません。
window.WORDBOOK_CONFIG = {
  download: "words_data_download_URL",
  submit: "catch_URL",
  // 登録アプリの sendDataToLambda 内の fetch の接続先。download と両方の設定が必要です。
  register: "words_register_URL",
};
