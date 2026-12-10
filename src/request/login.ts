interface LoginResponse {
  status: string;
  error_code: number;
  error_message: string;
  data: {
    token: string;
  };
}

export const login = async (account: string, password: string) => {
  const response = await fetch('https://passport.ziroom.com/index.php?r=account%2Flogin%2Flogin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'ZiroomerProject/7.14.7 (iPhone; iOS 18.5; Scale/3.00)',
    },
    body: new URLSearchParams({ username: account, password }).toString(),
  });

  const { status, error_code, error_message, data } = (await response.json()) as LoginResponse;
  if (status === 'success' && error_code === 0 && data?.token) {
    return data.token;
  }
  throw new Error(error_message || `登录失败 (error_code: ${error_code})`);
};
