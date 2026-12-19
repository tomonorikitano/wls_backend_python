// 元のアプリと同じ接続先を引用符の中に設定してください。
// 未設定のままならサンプルで動作し、回答は送信しません。
window.WORDBOOK_CONFIG = {
  download: "https://mwlgt31iu3.execute-api.ap-northeast-1.amazonaws.com/demo_s3tohtml/",
  submit: "https://9h2caq2cuc.execute-api.ap-northeast-1.amazonaws.com/RightAndWrong_api/",
  // 登録アプリの sendDataToLambda 内の fetch の接続先。download と両方の設定が必要です。
  register: "https://0ik4fbpqda.execute-api.ap-northeast-1.amazonaws.com/demonstration_ToS3/",
};
