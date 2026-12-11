# Homebridge Ziroom Platform

自如智能硬件 HomeBridge 插件

## 安装

```shell
npm i -g --unsafe-perm homebridge homebridge-ziroom
```

## 配置

可使用 `account` + `password` 自动登录（推荐），或自行抓取自如 APP 登录后的 Token 手动配置：

```jsonc
{
  "platforms": [
    {
      "platform": "ZiroomHomebridgePlugin",
      "name": "Ziroom",
      "account": "手机号",        // 账号密码登录（会通过 HTTP 接口换取 token）
      "password": "登录密码",
      // "token": "token",         // 或手动填 token（与 account/password 二选一）
      "hid": "合同号",            // 可选，填入后自动查找对应房间
      "detectorPollIntervalMinutes": 0.5, // 可选，水浸传感器轮询分钟数，默认 0.5
      "lockPollIntervalMinutes": 60,      // 可选，智能锁电量/开锁记录轮询分钟数，默认 60
      "apiPort": 40291,          // 可选，本地 HTTP API 端口（供 HA 调用），0 表示禁用
      "apiToken": "随机字符串"   // 可选，HTTP API 鉴权 token（X-Api-Token 头）
    }
  ]
}
```

## 支持的设备

- [x] 空调
- [x] 灯
- [x] 窗帘
- [x] 智能门锁（电量、最近开锁记录、密码管理，见下文）
- [ ] 浴霸
- [x] 水浸传感器（只读，含电量；已实机验证）
- [ ] 烟雾传感器
- [ ] 燃气报警器
- [ ] 单键开关
- [ ] 双键开关

HomeKit 将水浸传感器表示为 Leak Sensor，将智能门锁的电量表示为 Battery、最近开锁表示为 Contact Sensor。

## 智能门锁密码管理

插件内置一个可选的**本地 HTTP API**，用于修改门锁永久密码 / 生成临时密码 / 查询当前密码。所有密码改动都走这一套实现（单一路径），并把「最近设置的永久密码」持久化在插件里（HomeKit 配件信息 `FirmwareRevision` 也会回显当前密码）。

### HTTP API

| 方法 | 路径 | 请求体 | 说明 |
|---|---|---|---|
| GET | `/lock/password` | - | 返回 `{"password":"当前永久密码"}` |
| POST | `/lock/password` | `{"content":"新密码"}` | 修改永久密码 |
| POST | `/lock/temp-password` | `{"content":"临时密码","validMinutes":120}` | 生成临时密码（默认 120 分钟） |

鉴权：配置了 `apiToken` 时，请求需带 `X-Api-Token: <apiToken>` 头。

### 接入 Home Assistant（通用步骤）

在 `configuration.yaml` 中配置。下面占位符的含义：

- `<HOST>`：Homebridge 所在主机的地址（HA 与 Homebridge 同机则填 `localhost`，不同机则填 Homebridge 主机的局域网 IP，如 `192.168.32.5`）
- `<PORT>`：插件配置里的 `apiPort`（如上例的 `40291`）
- `<TOKEN>`：插件配置里的 `apiToken`（鉴权用，请求头 `X-Api-Token` 带上）

```yaml
rest:
  - resource: http://<HOST>:<PORT>/lock/password
    scan_interval: 300
    headers:
      X-Api-Token: <TOKEN>
    sensor:
      - name: 自如锁当前密码
        value_template: "{{ value_json.password }}"

input_text:
  ziroom_lock_new_password:
    name: 新永久密码
    min: 6
    max: 16
    mode: password
  ziroom_lock_temp_password:
    name: 临时密码
    min: 6
    max: 16
    mode: password

input_number:
  ziroom_lock_temp_valid_minutes:
    name: 临时密码有效期（分钟）
    min: 10
    max: 1440
    initial: 120
    step: 10
    mode: box

rest_command:
  ziroom_set_lock_password:
    url: http://<HOST>:<PORT>/lock/password
    method: post
    content_type: application/json
    headers:
      X-Api-Token: <TOKEN>
    payload: '{"content": "{{ password }}"}'
  ziroom_create_temp_password:
    url: http://<HOST>:<PORT>/lock/temp-password
    method: post
    content_type: application/json
    headers:
      X-Api-Token: <TOKEN>
    payload: '{"content": "{{ password }}", "validMinutes": {{ valid_minutes | default(120) }}}'
```

脚本（`scripts.yaml`）：

```yaml
ziroom_rotate_lock_password:
  alias: 修改门锁永久密码
  sequence:
    - service: rest_command.ziroom_set_lock_password
      data:
        password: "{{ states('input_text.ziroom_lock_new_password') }}"

ziroom_create_temp_password:
  alias: 生成门锁临时密码
  sequence:
    - service: rest_command.ziroom_create_temp_password
      data:
        password: "{{ states('input_text.ziroom_lock_temp_password') }}"
        valid_minutes: "{{ states('input_number.ziroom_lock_temp_valid_minutes') | int(120) }}"
```

## 注意

- 密码接口由自如 App 7.22.7 逆向得出，随 App 升级可能失效。
- 密码改动需在锁联网状态下进行；修改永久密码有频率限制（cooldown），失败信息会写入 Homebridge 日志。
- 临时密码用于访客/保洁等场景，到期自动失效。
