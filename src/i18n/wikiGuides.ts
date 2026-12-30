import type { ComponentDefinition } from '../engine/componentMeta';
import type { ComponentType } from '../engine/types';
import { getComponentShortName, type AppLanguage } from './translations';

export interface ComponentWikiEntry {
  title: string;
  analogy: string;
  summary: string;
  howItWorks: string;
  wiringSteps: string[];
  commonMistakes: string[];
  application: string;
  safetyNote?: string;
}

type BilingualWiki = Record<AppLanguage, ComponentWikiEntry>;

const DETAILED_WIKI: Partial<Record<ComponentType, BilingualWiki>> = {
  resistor: {
    vi: {
      title: 'Điện trở (Resistor)',
      analogy: 'Giống như một đoạn ống nước bị bóp nhỏ lại: nước (dòng điện) đi qua sẽ chảy chậm hơn và yếu bớt, không làm vỡ vòi (đèn LED) phía sau.',
      summary: 'Cản bớt dòng điện để bảo vệ các linh kiện nhạy cảm như đèn LED, chân chip Arduino/ESP32 hoặc chia điện áp.',
      howItWorks: 'Giá trị càng lớn (đơn vị Ω, kΩ, MΩ) thì cản dòng càng mạnh. Năng lượng dư biến thành nhiệt tỏa ra thân điện trở.',
      wiringSteps: [
        'Điện trở không phân cực âm/dương nên cắm chiều nào cũng được.',
        'Muốn hạn dòng cho đèn LED: nối một chân điện trở vào cực dương (+), chân còn lại vào chân dài (Anode) của đèn LED.',
        'Dùng 330Ω–1kΩ cho nguồn 5V–9V với LED thường.',
      ],
      commonMistakes: [
        'Mắc LED thẳng vào pin 9V mà không có điện trở sẽ làm LED cháy ngay lập tức.',
        'Chọn giá trị quá lớn (ví dụ 100kΩ) cho đèn LED sẽ khiến đèn sáng rất mờ hoặc không thấy sáng.',
      ],
      application: 'Hạn dòng cho LED, kéo lên/kéo xuống (pull-up/pull-down) cho nút nhấn, chia áp đọc cảm biến.',
    },
    en: {
      title: 'Resistor',
      analogy: 'Like a narrow section of a water pipe: it slows down water (electric current) so the faucet (LED) downstream does not burst.',
      summary: 'Limits electric current to protect delicate parts like LEDs and microcontroller pins, or divides voltage.',
      howItWorks: 'Higher resistance (Ω, kΩ, MΩ) blocks more current. Extra energy dissipates gently as heat.',
      wiringSteps: [
        'Resistors have no polarity — either direction works.',
        'To protect an LED: connect one leg to power (+) and the other leg to the LED anode (+).',
        'Use 330Ω–1kΩ for a standard LED on 5V–9V.',
      ],
      commonMistakes: [
        'Connecting an LED directly to a 9V battery without a resistor burns it out instantly.',
        'Using too large a value (e.g. 100kΩ) makes the LED look completely dark.',
      ],
      application: 'LED current limiting, button pull-up/pull-down, sensor voltage dividers.',
    },
  },
  led: {
    vi: {
      title: 'Đèn LED phát quang',
      analogy: 'Giống như một cái van nước một chiều phát sáng: nước chỉ chảy qua được đúng chiều, và mỗi khi chảy qua nó sẽ tỏa ánh sáng.',
      summary: 'Biến dòng điện một chiều nhỏ thành ánh sáng với nhiều màu (đỏ, xanh lá, vàng, xanh dương, trắng) và rất tiết kiệm pin.',
      howItWorks: 'LED chỉ sáng khi chân Dương (Anode / +) có điện áp cao hơn chân Âm (Cathode / −) khoảng 1.8V–3.2V tùy màu.',
      wiringSteps: [
        'Xác định đúng 2 chân: Anode (+) nối về phía nguồn dương qua điện trở hạn dòng.',
        'Cathode (−) nối về cực âm pin hoặc chân GND.',
        'Luôn mắc nối tiếp 1 điện trở 220Ω–1kΩ để giữ dòng dưới 20mA.',
      ],
      commonMistakes: [
        'Đấu ngược chân + và − thì đèn sẽ không sáng (không hư ngay nhưng không chạy).',
        'Quên điện trở hạn dòng khiến dòng vượt quá mức cho phép làm cháy LED.',
      ],
      application: 'Đèn báo nguồn, tín hiệu trạng thái, đèn trang trí, báo lỗi mạch.',
    },
    en: {
      title: 'Light-Emitting Diode (LED)',
      analogy: 'Like a one-way glowing valve: electricity can only flow in one direction, and it lights up as it passes through.',
      summary: 'Converts a small DC current into visible light while drawing very little power.',
      howItWorks: 'Lights up only when Anode (+) is about 1.8V–3.2V higher than Cathode (−), depending on color.',
      wiringSteps: [
        'Connect Anode (+) toward power (+) through a current-limiting resistor.',
        'Connect Cathode (−) toward battery negative or GND.',
        'Always place a 220Ω–1kΩ resistor in series to stay under 20mA.',
      ],
      commonMistakes: [
        'Wiring it backwards leaves the LED dark.',
        'Omitting the resistor lets too much current flow and burns the LED.',
      ],
      application: 'Power indicators, status lights, alerts, displays.',
    },
  },
  battery_9v: {
    vi: {
      title: 'Pin 9V (Nguồn điện DC)',
      analogy: 'Giống như một bồn nước đặt trên cao: cực Dương (+) là mặt nước áp suất cao, cực Âm (−) là đáy xả. Điện luôn chảy từ + vòng qua mạch về −.',
      summary: 'Cung cấp điện áp một chiều (DC) 9V gọn nhẹ để nuôi các mạch học tập cơ bản mà không cần cắm ổ điện 220V.',
      howItWorks: 'Dòng điện đi ra từ cực (+), đi qua công tắc, điện trở, đèn/motor rồi bắt buộc phải quay về cực (−) để tạo thành vòng kín.',
      wiringSteps: [
        'Chọn dây màu ĐỎ nối từ cực (+) vào đầu mạch (công tắc, chân VCC/IN).',
        'Chọn dây màu ĐEN nối từ cực (−) về mass chung (GND) của mạch.',
        'Nếu chỉ nối mỗi dây (+) mà không nối dây (−) thì mạch hở — không có dòng điện chạy.',
      ],
      commonMistakes: [
        'Nối thẳng cực (+) vào cực (−) không qua tải (chập mạch) sẽ làm pin nóng rực và tụt điện rất nhanh.',
        'Nối nguồn 9V thẳng vào bo 3.3V (ESP32) hoặc LED không điện trở sẽ làm cháy linh kiện.',
      ],
      application: 'Nuôi mạch LED cơ bản, mạch cảm biến LDR/NPN, còi báo, mạch test trên breadboard.',
    },
    en: {
      title: '9V Battery (DC Power Source)',
      analogy: 'Like an elevated water tank: the (+) terminal pushes water out under pressure and the (−) terminal is the return drain.',
      summary: 'Provides safe, portable 9V DC power for beginner electronics experiments without touching 220V mains.',
      howItWorks: 'Current flows out of (+), through switches and loads, and MUST return to (−) to form a closed loop.',
      wiringSteps: [
        'Use a RED wire from (+) to the input of your circuit (switch, VCC, etc.).',
        'Use a BLACK wire from (−) back to your circuit ground (GND).',
        'A circuit with only (+) connected is an open loop — nothing runs.',
      ],
      commonMistakes: [
        'Shorting (+) directly to (−) heats up the battery and drains it rapidly.',
        'Feeding 9V directly into 3.3V chips or bare LEDs can damage them.',
      ],
      application: 'Basic LED labs, LDR/transistor circuits, buzzers, breadboard prototypes.',
    },
  },
  power_supply: {
    vi: {
      title: 'Bộ nguồn DC điều chỉnh',
      analogy: 'Giống như vòi nước có núm vặn áp lực: bạn chỉnh được đúng mức áp (3.3V, 5V, 12V, 24V…) tùy linh kiện cần nuôi.',
      summary: 'Nguồn cấp DC đa năng trong phòng thí nghiệm, cho phép tùy chỉnh điện áp và giới hạn dòng an toàn.',
      howItWorks: 'Giữ điện áp đầu ra ổn định đúng mức bạn đặt ở bảng Thuộc tính, dù tải nặng hay nhẹ.',
      wiringSteps: [
        'Chỉnh đúng điện áp trước khi bật mô phỏng (ESP32/OLED: 3.3V–5V, Arduino/LCD: 5V, Relay công nghiệp: 12V–24V).',
        'Nối cực (+) tới đường nguồn VCC/VIN của mạch, cực (−) tới GND chung.',
        'Tất cả linh kiện trong cùng một mạch điều khiển nên nối chung dây GND về cực (−) này.',
      ],
      commonMistakes: [
        'Để mặc định 12V hoặc 24V rồi cắm vào cảm biến 5V sẽ làm quá áp.',
        'Quên nối chung GND giữa bộ nguồn và vi điều khiển khiến tín hiệu bị nhiễu hoặc không nhận.',
      ],
      application: 'Cấp nguồn kiểm thử mạch ESP32, Arduino, động cơ DC, relay, van điện từ 24V.',
    },
    en: {
      title: 'Adjustable DC Power Supply',
      analogy: 'Like a water faucet with a pressure dial: set the exact voltage your circuit needs (3.3V, 5V, 12V, 24V...).',
      summary: 'Versatile bench DC supply with adjustable output voltage for testing any DC circuit safely.',
      howItWorks: 'Maintains a steady output voltage at the level configured in the Properties panel.',
      wiringSteps: [
        'Set the voltage before starting (3.3V–5V for ESP32/OLED, 5V for Arduino/LCD, 12V–24V for industrial relays).',
        'Connect (+) to VCC/VIN and (−) to shared GND.',
        'Tie all grounds in the same DC control system back to this (−) terminal.',
      ],
      commonMistakes: [
        'Leaving the supply at 12V/24V while connected to 5V logic parts.',
        'Forgetting a common GND between power supply and microcontroller.',
      ],
      application: 'Powering ESP32, Arduino, DC motors, relays, and 24V solenoid valves.',
    },
  },
  switch: {
    vi: {
      title: 'Công tắc bật/tắt',
      analogy: 'Giống như cây cầu nâng: hạ xuống (ĐÓNG) thì xe cộ (dòng điện) đi qua được; nâng lên (MỞ) thì mạch bị ngắt.',
      summary: 'Đóng hoặc mở đường dẫn điện bằng tay, giữ nguyên trạng thái cho đến khi bạn gạt lại.',
      howItWorks: 'Khi đóng, hai chân dẫn điện thẳng với nhau (điện trở gần 0Ω). Khi mở, hai chân hoàn toàn cách ly.',
      wiringSteps: [
        'Mắc nối tiếp trên dây Dương (+) (với điện AC nên mắc trên dây nóng L để an toàn).',
        'Một chân nối về nguồn (+), chân kia nối vào linh kiện cần điều khiển.',
        'Nhấp trực tiếp vào công tắc khi đang chạy mô phỏng để gạt BẬT/TẮT.',
      ],
      commonMistakes: [
        'Mắc song song công tắc với pin (+) và (−) sẽ gây chập mạch ngay khi bật.',
      ],
      application: 'Bật/tắt đèn, motor, chế độ nhạc/mic/text, nguồn chính của mạch.',
    },
    en: {
      title: 'Toggle Switch',
      analogy: 'Like a drawbridge: lowered (CLOSED) lets current cross; raised (OPEN) stops the flow completely.',
      summary: 'Manually opens or closes a circuit path and latches in place until flipped again.',
      howItWorks: 'Zero resistance when closed; infinite resistance (open circuit) when open.',
      wiringSteps: [
        'Wire it in series on the positive (+) wire (or Live L wire for AC safety).',
        'One pin goes to power, the other to the load.',
        'Click the switch directly during simulation to toggle ON/OFF.',
      ],
      commonMistakes: [
        'Wiring a switch straight across (+) and (−) creates a short circuit when closed.',
      ],
      application: 'Turning lights, motors, or modes ON/OFF.',
    },
  },
  push_button: {
    vi: {
      title: 'Nút nhấn nhả',
      analogy: 'Giống như chuông cửa: nhấn giữ thì kêu, thả tay ra là im ngay.',
      summary: 'Chỉ dẫn điện trong lúc bạn đang nhấn giữ, phù hợp làm nút khởi động, đếm số hoặc Reset.',
      howItWorks: 'Bên trong có lò xo giữ hai tiếp điểm tách nhau; khi nhấn, tiếp điểm chạm lại cho dòng đi qua.',
      wiringSteps: [
        'Mắc nối tiếp với tải hoặc nối một chân vào GND và chân kia vào chân GPIO của vi điều khiển.',
        'Thường dùng kèm điện trở kéo lên (pull-up) hoặc kéo xuống (pull-down) để không bị nhiễu.',
      ],
      commonMistakes: [
        'Nối nút nhấn vào chân chip mà bỏ trống không có điện trở pull-up/pull-down sẽ khiến tín hiệu nhảy loạn.',
      ],
      application: 'Nút bấm điều khiển, chuông cửa, nút Reset, nút Start/Stop.',
    },
    en: {
      title: 'Momentary Push Button',
      analogy: 'Like a doorbell: rings only while you hold it down, then springs back off.',
      summary: 'Closes the circuit only while pressed — great for triggers, counters, and resets.',
      howItWorks: 'An internal spring keeps contacts apart until pressed together.',
      wiringSteps: [
        'Wire in series with a load, or between a microcontroller GPIO pin and GND/VCC.',
        'Pair with a pull-up or pull-down resistor when reading into a chip.',
      ],
      commonMistakes: [
        'Leaving a digital input floating with no pull resistor causes random readings.',
      ],
      application: 'Doorbells, triggers, menu keys, Reset/Start inputs.',
    },
  },
  potentiometer: {
    vi: {
      title: 'Biến trở (Chiết áp)',
      analogy: 'Giống như núm vặn âm lượng loa: xoay sang trái nhỏ lại, xoay sang phải to lên mượt mà.',
      summary: 'Thay đổi điện trở liên tục bằng núm xoay để chỉnh độ sáng đèn, tốc độ quạt hoặc nhập giá trị analog.',
      howItWorks: 'Có 2 chân đầu cuối (giữa chúng là điện trở cố định) và 1 chân giữa (Wiper) chạy dọc theo dải điện trở đó.',
      wiringSteps: [
        'Dùng để chỉnh áp đọc vào Arduino/ESP32: chân trái nối 5V/3.3V, chân phải nối GND, chân giữa (Wiper) nối chân A0.',
        'Dùng để hạn dòng: lấy 1 chân ngoài và chân giữa (Wiper).',
      ],
      commonMistakes: [
        'Chỉ nối 2 chân ngoài cùng thì xoay núm cũng không thay đổi gì cả.',
      ],
      application: 'Chỉnh độ sáng LED, chỉnh âm lượng, đặt ngưỡng cảm biến, nhập số vào MCU.',
    },
    en: {
      title: 'Potentiometer',
      analogy: 'Like a radio volume knob: smoothly dial voltage or resistance up and down.',
      summary: 'Variable resistor controlled by turning a knob — ideal for dimming, tuning, and analog input.',
      howItWorks: 'Two outer pins span the full resistance while the center wiper slides along to tap any voltage in between.',
      wiringSteps: [
        'As a voltage divider for Arduino/ESP32: outer pins to VCC and GND, center wiper to A0.',
        'As a variable resistor: use one outer pin plus the center wiper.',
      ],
      commonMistakes: [
        'Connecting only the two outer pins makes the knob do nothing.',
      ],
      application: 'LED dimmers, volume knobs, threshold dials, analog test inputs.',
    },
  },
  ldr: {
    vi: {
      title: 'Quang trở LDR (Cảm biến ánh sáng)',
      analogy: 'Giống như đôi mắt nhạy sáng: trời sáng thì cho điện đi qua dễ dàng, trời tối thì cản lại rất mạnh.',
      summary: 'Phát hiện độ sáng/tối của môi trường bằng cách thay đổi điện trở theo cường độ ánh sáng chiếu vào.',
      howItWorks: 'Trời càng tối → điện trở tăng rất cao (hàng chục–trăm kΩ). Trời càng sáng → điện trở giảm xuống còn vài trăm Ω.',
      wiringSteps: [
        'Không phân cực — mắc chiều nào cũng được.',
        'Thường mắc nối tiếp với 1 điện trở cố định (ví dụ 10kΩ) thành mạch chia áp để kích Transistor hoặc đọc bằng chân A0.',
      ],
      commonMistakes: [
        'Nối LDR trực tiếp vào LED công suất lớn — dòng qua LDR rất nhỏ nên cần Transistor/Relay đệm.',
      ],
      application: 'Đèn đường tự bật khi trời tối, rèm cửa thông minh, cặp quang học không dây.',
    },
    en: {
      title: 'LDR Photoresistor (Light Sensor)',
      analogy: 'Like a light-sensitive eye: easy for current to pass in bright light, very hard in darkness.',
      summary: 'Detects light intensity by changing its resistance automatically.',
      howItWorks: 'Dark = very high resistance (tens–hundreds of kΩ). Bright = low resistance (a few hundred Ω).',
      wiringSteps: [
        'Non-polarized — either orientation works.',
        'Combine with a fixed resistor (e.g. 10kΩ) as a voltage divider feeding a transistor or analog pin A0.',
      ],
      commonMistakes: [
        'Driving heavy loads directly through an LDR instead of using a transistor or relay.',
      ],
      application: 'Automatic night lights, solar trackers, optical coupling.',
    },
  },
  npn: {
    vi: {
      title: 'Transistor NPN (Khóa & Khuếch đại điện tử)',
      analogy: 'Giống như một chiếc công tắc thông minh có thể bấm bằng một dòng điện rất nhỏ: chỉ cần "nhích nhẹ" ở chân B là cửa C → E mở rộng cho dòng lớn chạy qua.',
      summary: 'Dùng tín hiệu nhỏ (từ cảm biến hoặc chân chip) để bật/tắt tải lớn hơn như LED, còi, relay hoặc motor.',
      howItWorks: 'Khi điện áp chân Base (B) cao hơn chân Emitter (E) khoảng 0.6V–0.7V, dòng lớn được phép chảy từ Collector (C) về Emitter (E).',
      wiringSteps: [
        'Chân E (Emitter) nối về cực âm / GND.',
        'Chân C (Collector) nối vào cực âm của tải (ví dụ Cathode LED hoặc cuộn relay).',
        'Chân B (Base) nối qua điện trở 1kΩ–10kΩ tới tín hiệu điều khiển.',
      ],
      commonMistakes: [
        'Đưa tín hiệu thẳng vào chân B không qua điện trở có thể làm hỏng transistor.',
        'Nhầm thứ tự 3 chân B, C, E khiến mạch luôn tắt hoặc luôn sáng.',
      ],
      application: 'Đèn tự động LDR + NPN, mạch kích relay từ Arduino/ESP32, khuếch đại tín hiệu.',
    },
    en: {
      title: 'NPN Transistor',
      analogy: 'Like a smart switch flipped by a tiny electrical nudge: a trickle into Base (B) opens the highway from Collector (C) to Emitter (E).',
      summary: 'Uses a tiny sensor or chip signal to switch or amplify a much larger current.',
      howItWorks: 'When Base (B) is ~0.7V above Emitter (E), current flows freely from C to E.',
      wiringSteps: [
        'Tie Emitter (E) to GND.',
        'Connect Collector (C) to the low side of your load (LED cathode, relay coil, etc.).',
        'Feed Base (B) through a 1kΩ–10kΩ resistor from your control signal.',
      ],
      commonMistakes: [
        'Driving Base without a resistor can damage the junction.',
        'Swapping B/C/E pins stops the circuit from switching.',
      ],
      application: 'LDR auto night lights, relay drivers, signal amplification.',
    },
  },
  capacitor: {
    vi: {
      title: 'Tụ điện hóa (Có phân cực)',
      analogy: 'Giống như một chiếc bình chứa nước phụ: khi nguồn dư nước thì tích vào bình, khi nguồn chập chờn thì xả ra để nước chảy đều.',
      summary: 'Tích trữ năng lượng điện tạm thời, lọc phẳng nguồn điện DC và tạo độ trễ thời gian.',
      howItWorks: 'Càng lớn (µF) thì chứa càng nhiều điện và nạp/xả càng lâu.',
      wiringSteps: [
        'QUAN TRỌNG: Có phân cực! Chân (+) nối về nguồn Dương, chân (−) nối về GND.',
        'Mắc song song với nguồn cấp để lọc nhiễu cho ESP32, cảm biến, loa.',
      ],
      commonMistakes: [
        'Cắm ngược cực (+) và (−) có thể làm tụ phồng hoặc nổ ngoài đời thực.',
        'Dùng tụ áp thấp hơn điện áp nguồn (ví dụ tụ 10V cho nguồn 12V).',
      ],
      application: 'Lọc nguồn DC sau cầu diode, chống sụt áp cho ESP32/SIM, mạch tạo trễ RC.',
    },
    en: {
      title: 'Electrolytic Capacitor (Polarized)',
      analogy: 'Like a small reserve water tank: stores water when pressure is high and releases it smoothly when pressure dips.',
      summary: 'Stores electric charge temporarily to smooth DC power and create RC timing delays.',
      howItWorks: 'Higher capacitance (µF) holds more charge and takes longer to charge/discharge.',
      wiringSteps: [
        'Polarized! Connect (+) to positive rail and (−) to GND.',
        'Wire across VCC and GND to stabilize power for MCUs, sensors, and speakers.',
      ],
      commonMistakes: [
        'Reversing polarity can damage or pop a real electrolytic capacitor.',
      ],
      application: 'Power supply smoothing, decoupling, RC timers.',
    },
  },
  diode: {
    vi: {
      title: 'Diode chỉnh lưu (1N4007)',
      analogy: 'Giống như van nước một chiều: nước đi xuôi thì mở toang, đi ngược là khóa cứng.',
      summary: 'Chỉ cho dòng điện chạy qua theo đúng 1 chiều từ Anode (A) sang Cathode (K), chống cắm ngược nguồn.',
      howItWorks: 'Khi dẫn thuận sẽ sụt áp nhẹ khoảng 0.7V. Khi điện áp ngược lại, diode chặn gần như hoàn toàn dòng điện.',
      wiringSteps: [
        'Đầu không vạch (Anode / +) nối về phía nguồn dương.',
        'Đầu có vạch bạc (Cathode / −) nối về phía tải.',
      ],
      commonMistakes: [
        'Gắn ngược chiều khi làm diode bảo vệ ngược cực khiến mạch không có điện.',
      ],
      application: 'Chống cắm ngược nguồn, dập xung ngược cho cuộn relay, chỉnh lưu AC sang DC.',
    },
    en: {
      title: 'Rectifier Diode (1N4007)',
      analogy: 'Like a one-way check valve: lets current pass forward, slams shut in reverse.',
      summary: 'Allows current to flow strictly from Anode (A) to Cathode (K).',
      howItWorks: 'Drops ~0.7V when forward-biased; blocks reverse current.',
      wiringSteps: [
        'Connect Anode (no band) toward the positive supply.',
        'Connect Cathode (silver band) toward the load.',
      ],
      commonMistakes: [
        'Installing backwards blocks power completely.',
      ],
      application: 'Reverse-polarity protection, relay flyback protection, AC-to-DC rectification.',
    },
  },
  relay: {
    vi: {
      title: 'Rơ-le điện từ (Relay)',
      analogy: 'Giống như một người công nhân ngồi gạt cầu dao hộ bạn: bạn chỉ cần hét nhỏ (tín hiệu 5V DC) là người đó gạt công tắc đèn lớn (220V AC) giùm mà không hề chạm tay vào dây 220V.',
      summary: 'Dùng mạch điều khiển áp thấp (5V/12V/24V DC) để đóng cắt an toàn thiết bị áp cao (220V AC) mà hai bên vẫn cách ly hoàn toàn.',
      howItWorks: 'Khi có dòng chạy qua cuộn hút (A1–A2), nam châm điện kéo lá đồng làm COM nối sang NO (thường mở) và tách khỏi NC (thường đóng).',
      wiringSteps: [
        'Phía điều khiển: nối A1 vào chân kích (hoặc qua transistor), A2 về GND.',
        'Phía tải: cắt đôi dây nóng (L) của đèn/bơm 220V, một đầu vào COM, đầu kia vào NO.',
      ],
      commonMistakes: [
        'Đấu chung dây 220V AC sang chân cuộn hút DC sẽ làm hỏng mạch ngay.',
      ],
      application: 'Arduino/ESP32 bật tắt đèn 220V, máy bơm, quạt công suất lớn.',
      safetyNote: 'Ngoài đời thực tuyệt đối ngắt CB trước khi đấu vào tiếp điểm 220V AC!',
    },
    en: {
      title: 'Electromagnetic Relay',
      analogy: 'Like a helper flipping a wall switch for you: whisper a tiny 5V command and they safely toggle a 220V appliance with zero electrical contact between you and the mains.',
      summary: 'Lets a low-voltage DC circuit safely switch a high-power AC or DC load with complete isolation.',
      howItWorks: 'Energizing the coil (A1–A2) creates a magnetic pull that switches COM from NC to NO.',
      wiringSteps: [
        'Control side: drive A1 from your signal/transistor and connect A2 to GND.',
        'Load side: break the Live (L) wire — connect one end to COM and the other to NO.',
      ],
      commonMistakes: [
        'Mixing 220V AC mains wires into the low-voltage DC coil pins.',
      ],
      application: 'Switching 220V lamps, fans, and pumps from Arduino/ESP32.',
      safetyNote: 'Always turn off the breaker before touching real 220V AC relay contacts.',
    },
  },
  esp32: {
    vi: {
      title: 'Vi điều khiển ESP32 DevKit (Wi-Fi / Bluetooth)',
      analogy: 'Giống như một "bộ não mini" có sẵn Wi-Fi: bạn giao nhiệm vụ bằng khối lệnh Blockly hoặc code C++, nó sẽ đọc cảm biến và điều khiển đèn, loa, màn hình thay bạn.',
      summary: 'Bo mạch vi điều khiển 32-bit mạnh mẽ tích hợp Wi-Fi/Bluetooth, nhiều chân GPIO/ADC/I2C/SPI để làm dự án IoT và đa phương tiện.',
      howItWorks: 'Cần cấp nguồn 5V vào chân VIN (hoặc bật nguồn USB 5V trong bảng Thuộc tính) và nối GND. Khi có điện, chương trình sẽ tự chạy.',
      wiringSteps: [
        'Cấp nguồn: nối 5V vào VIN (hoặc bật công tắc Nguồn USB 5V) và nối GND về cực âm.',
        'Lưu ý logic 3.3V: các chân GPIO xuất/nhận mức 3.3V.',
        'Có thể bấm "Chế độ chân: Đủ chân (30 chân)" để luyện đấu nối giống board thật.',
      ],
      commonMistakes: [
        'Quên cấp nguồn cho ESP32 nên dù viết code đúng mạch vẫn đứng im.',
        'Quên nối chung GND với màn hình OLED, thẻ nhớ SD hoặc loa.',
      ],
      application: 'Nhà thông minh IoT, phát nhạc/hình ảnh lên OLED, đọc cảm biến không dây.',
    },
    en: {
      title: 'ESP32 DevKit (Wi-Fi / Bluetooth)',
      analogy: 'Like a tiny computer brain with built-in Wi-Fi: program it with Blockly or C++ and it reads sensors and controls lights, screens, and audio.',
      summary: 'Powerful 32-bit microcontroller with Wi-Fi/Bluetooth and rich GPIO/ADC/I2C/SPI peripherals.',
      howItWorks: 'Needs 5V on VIN (or toggle USB 5V Power in Properties) plus GND. Once powered, your program runs immediately.',
      wiringSteps: [
        'Power: connect 5V to VIN (or enable USB 5V) and GND to negative.',
        'GPIO pins operate at 3.3V logic.',
        'Switch to "Full (30 pins)" in Properties to practice real-world DevKit pinouts.',
      ],
      commonMistakes: [
        'Forgetting to power the ESP32 — code will not run without power.',
        'Missing a shared GND with OLED, microSD, or microphone modules.',
      ],
      application: 'Smart home IoT, OLED media dashboards, wireless sensor nodes.',
    },
  },
  arduino_uno: {
    vi: {
      title: 'Arduino Uno R3',
      analogy: 'Giống như "bộ não học sinh quốc dân": dễ dùng nhất, chân cắm to rõ, chịu khó, cực hợp để bắt đầu học lập trình phần cứng.',
      summary: 'Bo mạch vi điều khiển 5V phổ biến nhất thế giới, lý tưởng cho người mới bắt đầu với LED, nút nhấn, cảm biến, LCD và servo.',
      howItWorks: 'Nhận nguồn từ USB 5V hoặc chân VIN/5V + GND. Chạy vòng lặp lập trình từ trên xuống dưới liên tục.',
      wiringSteps: [
        'Bật nguồn USB 5V (hoặc cấp 5V vào chân 5V / 7–12V vào VIN) và nối GND.',
        'Cảm biến analog (biến trở, LDR) cắm vào A0–A5; đèn LED/Relay cắm vào D2–D13.',
        'Bấm nút "Mã lệnh" trên thanh công cụ để kéo thả khối lệnh Blockly.',
      ],
      commonMistakes: [
        'Quên nối dây GND từ mạch ngoài về chân GND của Arduino.',
        'Cắm LED trực tiếp vào chân D2 mà không qua điện trở hạn dòng.',
      ],
      application: 'Học lập trình Blockly/C++, máy tính bỏ túi LCD, xe robot, tưới cây tự động.',
    },
    en: {
      title: 'Arduino Uno R3',
      analogy: 'The classic starter brain for makers: simple, sturdy, clearly labeled pins, and perfect for your first hardware projects.',
      summary: 'The world’s most popular 5V beginner microcontroller board for LEDs, buttons, sensors, LCDs, and servos.',
      howItWorks: 'Powered via USB 5V or VIN/5V + GND, continuously running your Blockly or Arduino C++ program.',
      wiringSteps: [
        'Enable USB 5V (or supply 5V/VIN) and connect GND.',
        'Wire analog sensors (pots, LDR) to A0–A5 and digital loads (LEDs, relays) to D2–D13.',
        'Click "Code" in the top bar to program with Blockly blocks.',
      ],
      commonMistakes: [
        'Forgetting a common GND between Arduino and external circuits.',
        'Connecting LEDs directly to digital pins without resistors.',
      ],
      application: 'Learning Blockly/C++, LCD calculators, mini robots, smart irrigation.',
    },
  },
  oled_ssd1306: {
    vi: {
      title: 'Màn hình OLED SSD1306 (I2C)',
      analogy: 'Giống như một chiếc TV mini siêu nét chỉ cần 2 dây tín hiệu (SDA, SCL) để nói chuyện với chip.',
      summary: 'Màn hình đơn sắc/hai vùng màu độ tương phản cao, hiển thị chữ, số, biểu tượng, sóng micro và ảnh từ thẻ nhớ SD.',
      howItWorks: 'Nhận dữ liệu qua giao tiếp I2C (chân SDA truyền dữ liệu, SCL nhịp đồng hồ) và tự phát sáng từng điểm ảnh.',
      wiringSteps: [
        'VCC nối 3.3V hoặc 5V; GND nối GND chung.',
        'SDA nối chân SDA (GPIO21 trên ESP32 hoặc A4 trên Arduino Uno).',
        'SCL nối chân SCL (GPIO22 trên ESP32 hoặc A5 trên Arduino Uno).',
      ],
      commonMistakes: [
        'Nối ngược VCC và GND sẽ làm hỏng màn hình.',
        'Nối chéo SDA với SCL thì màn hình sẽ đen thui.',
      ],
      application: 'Hiển thị thông số cảm biến, sóng âm micro, đọc file văn bản/ảnh bitmap từ thẻ SD.',
    },
    en: {
      title: 'OLED SSD1306 Display (I2C)',
      analogy: 'Like a tiny high-contrast TV that only needs 2 signal wires (SDA, SCL) to talk to your microcontroller.',
      summary: 'Crisp miniature screen for text, sensor values, live mic waveforms, and bitmap images from microSD.',
      howItWorks: 'Uses I2C (SDA data, SCL clock) to turn individual self-lit pixels on and off.',
      wiringSteps: [
        'Connect VCC to 3.3V/5V and GND to shared GND.',
        'Connect SDA to SDA (GPIO21 on ESP32, A4 on Arduino Uno).',
        'Connect SCL to SCL (GPIO22 on ESP32, A5 on Arduino Uno).',
      ],
      commonMistakes: [
        'Reversing VCC and GND damages the display.',
        'Swapping SDA and SCL leaves the screen blank.',
      ],
      application: 'Sensor readouts, audio waveforms, viewing text/images from microSD.',
    },
  },
  sd_card: {
    vi: {
      title: 'Mô-đun thẻ nhớ microSD',
      analogy: 'Giống như một cái USB mini của mạch điện tử: dùng để cất giữ ảnh, file văn bản và âm thanh.',
      summary: 'Lưu trữ dữ liệu ngoại tuyến ngay trên mạch — bạn có thể tải file .txt, ảnh bitmap hoặc bản ghi âm micro vào thẻ để xem trên OLED.',
      howItWorks: 'Giao tiếp với vi điều khiển qua chuẩn SPI (CS, SCK, MOSI, MISO).',
      wiringSteps: [
        'VCC nối 3.3V/5V, GND nối GND chung.',
        'CS nối chân chọn chip (ví dụ GPIO5), SCK → GPIO18, MOSI → GPIO23, MISO → GPIO19 trên ESP32.',
        'Chọn thẻ nhớ trên bản vẽ rồi dùng bảng Thuộc tính để thêm/xem file văn bản hoặc ảnh.',
      ],
      commonMistakes: [
        'Quên nối dây nguồn VCC/GND nên thẻ nhớ không nhận.',
      ],
      application: 'Ghi log dữ liệu cảm biến, lưu bản ghi âm từ micro, chứa ảnh/văn bản hiển thị lên OLED.',
    },
    en: {
      title: 'microSD Card Module',
      analogy: 'Like a mini flash drive for your circuit: stores text notes, images, and recorded audio offline.',
      summary: 'Adds local file storage so you can save mic recordings or load text/bitmaps onto the OLED screen.',
      howItWorks: 'Communicates with the microcontroller using SPI (CS, SCK, MOSI, MISO).',
      wiringSteps: [
        'Connect VCC to 3.3V/5V and GND to shared GND.',
        'On ESP32: CS → GPIO5, SCK → GPIO18, MOSI → GPIO23, MISO → GPIO19.',
        'Select the module to manage text, image, or audio files in the Properties panel.',
      ],
      commonMistakes: [
        'Forgetting VCC/GND keeps the card inactive.',
      ],
      application: 'Data logging, storing audio recordings, loading OLED graphics/text.',
    },
  },
  microphone: {
    vi: {
      title: 'Mô-đun Micro thu âm',
      analogy: 'Giống như cái tai của mạch điện: nghe âm thanh bên ngoài (giọng nói, tiếng vỗ tay) rồi đổi thành tín hiệu điện.',
      summary: 'Thu âm thanh thật từ micro máy tính/điện thoại (hoặc giả lập) để lưu vào thẻ nhớ SD và vẽ sóng âm lên OLED.',
      howItWorks: 'Khi có âm thanh, điện áp chân tín hiệu OUT/AO dao động theo độ lớn của tiếng ồn.',
      wiringSteps: [
        'VCC nối 3.3V–5V, GND nối GND chung.',
        'Chân tín hiệu nối vào chân ADC (ví dụ GPIO34 trên ESP32 hoặc A0 trên Arduino).',
        'Trong bảng Thuộc tính, nhấn nút Ghi âm khi trình duyệt cấp quyền micro.',
      ],
      commonMistakes: [
        'Chưa cấp quyền micro trong trình duyệt khi muốn thu âm trực tiếp.',
      ],
      application: 'Ghi âm vào thẻ SD, đèn nháy theo nhạc, cảm biến tiếng vỗ tay bật đèn.',
    },
    en: {
      title: 'Microphone Module',
      analogy: 'Like ears for your circuit: listens to sound (voice, claps) and turns it into electrical signals.',
      summary: 'Captures real audio from your PC/phone mic (or test signal) to visualize on OLED or save to microSD.',
      howItWorks: 'The output voltage fluctuates in proportion to sound loudness.',
      wiringSteps: [
        'Connect VCC to 3.3V–5V and GND to shared GND.',
        'Wire signal OUT/AO to an ADC input (e.g. GPIO34 on ESP32 or A0 on Arduino).',
        'Use the Record button in Properties after allowing browser mic permission.',
      ],
      commonMistakes: [
        'Forgetting to grant microphone permission in the browser.',
      ],
      application: 'Audio recording to SD, sound-reactive LEDs, clap switches.',
    },
  },
  speaker: {
    vi: {
      title: 'Loa (Speaker)',
      analogy: 'Ngược lại với micro: loa là cái miệng của mạch điện, biến tín hiệu điện thành âm thanh bạn nghe được.',
      summary: 'Phát giai điệu, cảnh báo hoặc phát lại âm thanh theo trở kháng 4Ω/8Ω.',
      howItWorks: 'Dòng điện chạy qua cuộn dây trong nam châm làm màng loa rung đẩy không khí tạo sóng âm.',
      wiringSteps: [
        'Nối chân (+) tới chân phát âm thanh/tín hiệu, chân (−) về GND.',
        'Không nên cắm loa 4Ω thẳng vào chân chip công suất yếu ngoài đời — thường cần mạch khuếch đại.',
      ],
      commonMistakes: [
        'Mắc tắt tiếng trên loa hoặc âm lượng trình duyệt đang để 0.',
      ],
      application: 'Phát nhạc trên mạch ESP32 Media, loa báo động, đồ chơi âm thanh.',
    },
    en: {
      title: 'Speaker',
      analogy: 'The opposite of a microphone: a circuit’s voice that turns electrical waves back into sound.',
      summary: 'Plays tones, alerts, or melodies with selectable 4Ω/8Ω impedance.',
      howItWorks: 'Current flowing through the voice coil vibrates a cone inside a magnet to move air.',
      wiringSteps: [
        'Connect (+) to your audio output signal and (−) to GND.',
        'In real hardware, use an amplifier module instead of driving a 4Ω speaker straight from a chip pin.',
      ],
      commonMistakes: [
        'Checking the mute toggle or device volume if you hear no sound.',
      ],
      application: 'ESP32 media player, alarms, tone generators.',
    },
  },
  plc_unit: {
    vi: {
      title: 'Bộ điều khiển lập trình PLC',
      analogy: 'Giống như phiên bản "nồi đồng cối đá" của Arduino dùng trong nhà máy: chịu điện 24V công nghiệp, chống nhiễu tốt và bền bỉ.',
      summary: 'Điều khiển tự động dây chuyền máy bơm, van điện từ, motor 3 pha bằng ngôn ngữ thang Ladder hoặc Structured Text (ST).',
      howItWorks: 'Đọc ngõ vào (I0.0–I0.3: nút nhấn, phao, cảm biến) → xử lý theo chương trình hẹn giờ TON/chốt nhớ → bật ngõ ra (Q0.0–Q0.3).',
      wiringSteps: [
        'Cấp nguồn 24V DC vào chân +24V và 0V/M.',
        'Nối nút nhấn/cảm biến vào ngõ vào I0.x, nối cuộn relay/van/đèn báo vào ngõ ra Q0.x.',
        'Mở tab Mã lệnh → PLC để xem và chỉnh sửa chương trình Ladder/ST.',
      ],
      commonMistakes: [
        'Nối nhầm nguồn 220V AC thẳng vào bo PLC 24V DC.',
      ],
      application: 'Trạm bơm nước tự động, tủ điện điều khiển nhà xưởng, tưới tiêu thông minh.',
    },
    en: {
      title: 'PLC Controller (IEC 61131-3)',
      analogy: 'Like the heavy-duty industrial cousin of Arduino: built for 24V factory panels, noisy motors, and 24/7 reliability.',
      summary: 'Automates pumps, solenoid valves, and 3-phase motors using Ladder Logic or Structured Text (ST).',
      howItWorks: 'Scans inputs (I0.0–I0.3) → executes timers/logic → updates outputs (Q0.0–Q0.3).',
      wiringSteps: [
        'Supply 24V DC to +24V and 0V/M.',
        'Wire buttons/sensors to I0.x and relay coils/valves/lamps to Q0.x.',
        'Open Code → PLC tab to view or edit the Ladder/ST program.',
      ],
      commonMistakes: [
        'Feeding 220V AC straight into 24V DC input terminals.',
      ],
      application: 'Automated pumping stations, factory panels, smart irrigation.',
    },
  },
  cb_1p: {
    vi: {
      title: 'Aptomat / Cầu dao tự động MCB 1P',
      analogy: 'Giống như "vệ sĩ" đứng canh cửa nhà: bình thường cho dòng điện đi qua, nhưng hễ có chập điện hay quá tải là tự sập cầu dao bảo vệ cả nhà.',
      summary: 'Đóng cắt nguồn điện AC 220V bằng tay và tự động ngắt khi dòng vượt định mức (quá tải / ngắn mạch).',
      howItWorks: 'Mắc nối tiếp đầu nguồn AC. Khi dòng vượt quá ngưỡng (ví dụ 16A), CB nhảy về OFF.',
      wiringSteps: [
        'Nối dây nóng L từ nguồn AC vào L_IN, dây nguội N vào N_IN.',
        'Lấy nguồn ra từ L_OUT và N_OUT đi tới công tắc, ổ cắm hoặc thiết bị.',
      ],
      commonMistakes: [
        'Đấu dây tải vào trước CB sẽ khiến CB không bảo vệ được thiết bị.',
      ],
      application: 'Bảo vệ tổng mạch đèn, ổ cắm, máy bơm nước 220V.',
      safetyNote: 'Luôn kiểm tra dòng định mức CB phù hợp với cỡ dây dẫn!',
    },
    en: {
      title: 'MCB Circuit Breaker (1-Pole)',
      analogy: 'Like a loyal bodyguard at your front door: lets normal power through, but slams the door shut immediately during an overload or short circuit.',
      summary: 'Manually switches 220V AC power and automatically trips when current exceeds its rating.',
      howItWorks: 'Wired in series with the AC supply; trips to OFF if current exceeds the rated limit (e.g. 16A).',
      wiringSteps: [
        'Connect incoming Live (L) to L_IN and Neutral (N) to N_IN.',
        'Feed downstream switches, sockets, or loads from L_OUT and N_OUT.',
      ],
      commonMistakes: [
        'Connecting loads upstream of the breaker leaves them unprotected.',
      ],
      application: 'Protecting lighting, sockets, and 220V water pumps.',
      safetyNote: 'Always match breaker ampacity to your wire gauge.',
    },
  },
  water_tank: {
    vi: {
      title: 'Bồn chứa nước (Thủy lực)',
      analogy: 'Trong hệ thống nước, bồn trên cao giống hệt cục pin trong mạch điện: đặt càng cao thì áp suất nước chảy xuống càng mạnh.',
      summary: 'Chứa nước cấp cho hệ thống van điện từ và péc tưới; hiển thị mực nước trực quan theo thời gian thực.',
      howItWorks: 'Nước chảy vào từ máy bơm qua cổng IN và chảy ra phía dưới qua cổng OUT nhờ áp suất thủy tĩnh.',
      wiringSteps: [
        'Dùng đường ống nước (khác với dây điện) nối từ đầu đẩy bơm vào cổng IN.',
        'Nối từ cổng OUT xuống van điện từ hoặc péc tưới.',
      ],
      commonMistakes: [
        'Nối nhầm dây điện vào cổng ống nước — hệ thống điện và thủy lực hoàn toàn tách biệt.',
      ],
      application: 'Hệ thống tưới tự động, cấp nước sinh hoạt kèm phao điện chống tràn.',
    },
    en: {
      title: 'Water Storage Tank (Hydraulics)',
      analogy: 'In hydraulics, an elevated water tank works just like a battery in electricity: the higher it sits, the stronger the water pressure.',
      summary: 'Stores water for valves and sprinklers with a live animated water-level gauge.',
      howItWorks: 'Fills from a pump via IN and supplies gravity pressure out through OUT.',
      wiringSteps: [
        'Run a water pipe from the pump discharge into IN.',
        'Run an outlet pipe from OUT to solenoid valves or sprinklers.',
      ],
      commonMistakes: [
        'Mixing up electrical wires and water pipes — both networks stay separate.',
      ],
      application: 'Automatic irrigation and float-switch pump control.',
    },
  },
};

function buildFallbackWiki(def: ComponentDefinition, lang: AppLanguage): ComponentWikiEntry {
  const displayName = lang === 'en' ? getComponentShortName(def.type, def.shortName, 'en') : def.name;
  const pinPreview = def.pins
    .slice(0, 8)
    .map((p) => p.label || p.id)
    .join(', ');
  const morePins = def.pins.length > 8 ? ` (+${def.pins.length - 8})` : '';

  if (lang === 'en') {
    const categoryAnalogy: Record<string, string> = {
      connectors: 'Like a doorway or power socket: it cleanly links signals or power between your circuit board and external cables.',
      hydraulics: 'Works like plumbing hardware — carries, stores, or controls water flow separately from electrical wires.',
      ac_power: 'Handles higher-voltage 220V/380V industrial power — treat it like heavy household wiring with proper protection.',
      ac_loads: 'Turns electrical energy into visible motion, light, heat, or sound.',
      logic: 'Acts like a simple yes/no decision rule based on HIGH (1) and LOW (0) voltage signals.',
      input: 'Acts as a sense organ or manual control that tells the rest of your circuit what is happening.',
      output: 'Shows results you can see, hear, or feel.',
      semi: 'Controls or shapes electricity electronically without moving mechanical parts.',
      power: 'Supplies steady electrical energy to push current around your closed circuit loop.',
    };
    return {
      title: displayName,
      analogy:
        categoryAnalogy[def.category] ??
        'A building block in your circuit that works together with power, ground, and signal wires.',
      summary: `Standard ${displayName} module with ${def.pins.length} pins (${pinPreview}${morePins}). Use it on the canvas to wire and test real behavior.`,
      howItWorks: `Connect its pins according to their labels (${pinPreview}${morePins}). Power and return paths must form a closed loop before the simulation activates it.`,
      wiringSteps: [
        `Check the pin labels shown around the symbol: ${pinPreview}${morePins}.`,
        'Connect power/VCC/L pins first, then GND/N return wires, then signal lines.',
        'Click "Start" on the top toolbar to see live current, voltage, or status feedback.',
      ],
      commonMistakes: [
        'Leaving GND/N disconnected so current has no complete return path.',
        'Connecting wires to the wrong pin type (e.g. power straight into a signal or NC pin).',
      ],
      application: 'Use inside schematics, breadboard prototypes, or industrial/IoT diagrams.',
      safetyNote:
        def.category === 'ac_power' || def.category === 'ac_loads'
          ? 'In real-world wiring, always isolate mains power with a breaker (MCB/RCCB) before touching conductors.'
          : undefined,
    };
  }

  const categoryAnalogyVi: Record<string, string> = {
    connectors: 'Giống như "cửa ra vào" của bo mạch: giúp cắm rút dây cáp tín hiệu hoặc nguồn điện từ thiết bị bên ngoài vào một cách gọn gàng, chắc chắn.',
    hydraulics: 'Giống như thiết bị ống nước trong nhà: dùng để chứa, bơm, đóng mở hoặc phun nước (hoàn toàn tách biệt với dây điện).',
    ac_power: 'Thuộc nhóm điện lưới áp cao (220V/380V) — giống hệ thống điện trong gia đình/nhà xưởng, cần đi qua CB bảo vệ an toàn.',
    ac_loads: 'Biến điện năng thành chuyển động, ánh sáng, nhiệt hoặc âm thanh để bạn thấy kết quả hoạt động.',
    logic: 'Giống như người gác cổng biết suy luận Đúng (1 / mức cao) và Sai (0 / mức thấp) theo quy tắc cố định.',
    input: 'Giống như giác quan hoặc nút bấm: nhận thông tin từ môi trường hoặc tay người rồi báo về cho mạch.',
    output: 'Là nơi "thể hiện kết quả" của mạch (phát sáng, hiển thị chữ, kêu bíp hoặc quay).',
    semi: 'Giống như những chiếc van và công tắc điện tử siêu nhỏ hoạt động bằng điện, không có bộ phận cơ khí chuyển động.',
    power: 'Là "bể chứa năng lượng" đẩy dòng điện chảy qua toàn bộ mạch kín.',
  };

  return {
    title: displayName,
    analogy:
      categoryAnalogyVi[def.category] ??
      'Một khối chức năng trong mạch điện, phối hợp với nguồn (+), mass (−) và các đường tín hiệu để hoàn thành nhiệm vụ.',
    summary: def.function,
    howItWorks: `Linh kiện này có ${def.pins.length} chân (${pinPreview}${morePins}). Dòng điện hoặc tín hiệu phải đi vào và có đường quay về khép kín thì mô phỏng mới hoạt động đầy đủ.`,
    wiringSteps: [
      `Xem kỹ tên các chân quanh ký hiệu: ${pinPreview}${morePins}.`,
      'Nối đường nguồn (VCC / VIN / + / L) trước, sau đó nối dây hồi (GND / − / N), cuối cùng mới nối các dây tín hiệu.',
      'Nhấn nút "Bắt đầu" trên thanh công cụ để quan sát chiều dòng điện và trạng thái hoạt động.',
    ],
    commonMistakes: [
      'Quên nối dây hồi GND / N khiến mạch bị hở, linh kiện không chạy.',
      'Đấu nhầm dây nguồn vào chân tín hiệu hoặc chân NC (chân không dùng).',
    ],
    application: def.application,
    safetyNote: def.safetyNote,
  };
}

export function getComponentWikiGuide(
  def: ComponentDefinition,
  lang: AppLanguage
): ComponentWikiEntry {
  const custom = DETAILED_WIKI[def.type];
  if (custom) return custom[lang] ?? custom.vi;
  return buildFallbackWiki(def, lang);
}
