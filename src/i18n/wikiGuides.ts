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
  ic_555: {
    vi: {
      title: 'IC tạo xung NE555',
      analogy: 'Giống như một "người đánh nhịp trống" bền bỉ: cứ đều đặn đếm tích-tắc là bật rồi tắt ngõ ra OUT, giúp đèn nhấp nháy hoặc còi kêu tít tít mà không cần lập trình chip.',
      summary: 'IC hẹn giờ kinh điển nhất thế giới điện tử, dùng để tạo xung vuông nhấp nháy, còi báo hoặc mạch trễ thời gian.',
      howItWorks: 'Cấp nguồn VCC (5V–12V) và GND. Khi có điện (chế độ tạo xung tự do) hoặc có tín hiệu kích ở TRG, chân OUT sẽ liên tục đảo mức CAO/THẤP theo tần số đặt trong Thuộc tính (hoặc R-C ở chế độ đủ 8 chân).',
      wiringSteps: [
        'Nối VCC về cực dương (+ 5V đến 12V) và GND về cực âm (−).',
        'Nối chân OUT qua điện trở 330Ω–1kΩ vào đèn LED (hoặc vào còi/chân CLK của IC đếm CD4017).',
        'Nếu dùng chế độ kích 1 lần, nối nút nhấn hoặc tín hiệu xung vào chân TRG.',
        'Muốn luyện chân chuẩn DIP-8 giống ngoài đời, chuyển "Chế độ chân: Đủ chân" trong bảng Thuộc tính.',
      ],
      commonMistakes: [
        'Quên nối dây GND hoặc VCC khiến IC đứng im không phát xung.',
        'Cắm LED thẳng vào chân OUT không qua điện trở hạn dòng.',
        'Cấp quá 15V cho IC 555 thường sẽ làm cháy chip ngoài đời thực.',
      ],
      application: 'Đèn LED nhấp nháy, còi báo động, bộ phát xung nhịp cho CD4017/74HC595, mạch hẹn giờ tắt quạt/đèn.',
    },
    en: {
      title: 'NE555 Timer IC',
      analogy: 'Like a tireless drummer keeping the beat: it flips its output ON and OFF at a steady rhythm to blink LEDs or chirp buzzers — with zero coding needed.',
      summary: 'The world’s most iconic timer chip, used for square-wave pulses, blinking lights, alarms, and simple time delays.',
      howItWorks: 'Powered by VCC (5V–12V) and GND. Depending on mode and TRG input, OUT alternates between HIGH and LOW at the configured frequency (or external R-C timing).',
      wiringSteps: [
        'Connect VCC to +5V–12V and GND to negative (−).',
        'Wire OUT through a 330Ω–1kΩ resistor to an LED, or directly to a CD4017 CLK pin.',
        'For monostable trigger tests, connect a button or pulse source to TRG.',
        'Switch to "Full pins" in Properties to inspect the real DIP-8 pinout.',
      ],
      commonMistakes: [
        'Forgetting VCC or GND leaves the timer dead.',
        'Driving an LED from OUT without a series resistor.',
        'Exceeding ~15V supply on a standard NE555 chip in real life.',
      ],
      application: 'LED flashers, beepers, clock generators for CD4017, turn-off delay timers.',
    },
  },
  opamp_lm358: {
    vi: {
      title: 'IC Khuếch đại thuật toán LM358 (Op-Amp)',
      analogy: 'Giống như một chiếc "kính lúp điện áp": tín hiệu rất nhỏ từ micro hay cảm biến đi qua nó sẽ được phóng to rõ ràng hơn gấp nhiều lần.',
      summary: 'Bộ khuếch đại tín hiệu điện áp analog, rất hay dùng trong mạch cảm biến ánh sáng, nhiệt độ và âm thanh cơ bản.',
      howItWorks: 'So sánh chênh lệch điện áp giữa chân không đảo (IN+) và chân đảo (IN−), rồi nhân lên theo độ lợi (Gain) và xuất ra chân OUT (bị giới hạn trong khoảng GND đến VCC).',
      wiringSteps: [
        'Nối VCC về nguồn dương (5V–12V) và GND về cực âm (−).',
        'Đưa tín hiệu cảm biến cần khuếch đại hoặc so sánh vào IN+ và mức tham chiếu vào IN−.',
        'Lấy tín hiệu đã khuếch đại ở chân OUT đưa sang tải nhỏ, đồng hồ đo hoặc chân ADC.',
      ],
      commonMistakes: [
        'Quên nối nguồn VCC/GND cho Op-Amp (nhiều người mới vẽ sơ đồ cứ tưởng nó tự có điện).',
        'Mong đợi ngõ ra OUT vượt cao hơn điện áp nguồn VCC.',
      ],
      application: 'Khuếch đại tín hiệu micro/cảm biến yếu, mạch đệm điện áp, lọc nhiễu tín hiệu tương tự.',
    },
    en: {
      title: 'LM358 Operational Amplifier (Op-Amp)',
      analogy: 'Like a magnifying glass for voltage: it boosts tiny signals from microphones or sensors so the rest of your circuit can clearly read them.',
      summary: 'Dual general-purpose analog amplifier used in sensor conditioning, buffering, and basic audio circuits.',
      howItWorks: 'Amplifies the voltage difference between IN+ and IN− by the configured gain, outputting the result on OUT (clamped between GND and VCC).',
      wiringSteps: [
        'Connect VCC to +5V–12V and GND to negative (−).',
        'Feed the signal into IN+ and a reference voltage into IN−.',
        'Read the amplified voltage at OUT with a meter, LED driver, or ADC pin.',
      ],
      commonMistakes: [
        'Forgetting to wire VCC and GND — an Op-Amp needs power to work.',
        'Expecting OUT to go higher than VCC or lower than GND.',
      ],
      application: 'Amplifying weak sensor/mic signals, voltage buffers, analog filters.',
    },
  },
  comparator_lm393: {
    vi: {
      title: 'IC So sánh điện áp LM393',
      analogy: 'Giống như "trọng tài chấm điểm": cứ nhìn 2 đội IN+ và IN−, hễ IN+ cao điểm hơn thì giơ cờ BẬT ở OUT, thấp hơn thì TẮT ngay.',
      summary: 'So sánh hai điện áp analog và đổi thành tín hiệu số dứt khoát (CAO / THẤP) để tự động bật tắt đèn, quạt, còi.',
      howItWorks: 'Khi điện áp tại IN+ lớn hơn IN−, ngõ ra OUT xuất mức cao/bật. Khi IN+ nhỏ hơn IN−, ngõ ra kéo xuống thấp (GND). Rất lý tưởng để cài ngưỡng bằng biến trở.',
      wiringSteps: [
        'Cấp VCC (5V–12V) và nối GND chung.',
        'Nối biến trở chia áp vào IN− để đặt "mức ngưỡng" mong muốn.',
        'Nối cảm biến (LDR, NTC, độ ẩm đất) vào IN+.',
        'Nối ngõ ra OUT tới LED (qua điện trở) hoặc chân kích transistor/relay.',
      ],
      commonMistakes: [
        'Chỉnh ngưỡng ở IN− quá cao hoặc quá thấp khiến ngõ ra luôn dính cứng ở 1 trạng thái.',
        'Ngoài đời thực LM393 có ngõ ra cực thu hở (open-collector) nên thường cần thêm điện trở kéo lên VCC.',
      ],
      application: 'Mạch cảm biến ánh sáng bật đèn tự động, báo nhiệt độ quá ngưỡng, dò vạch xe robot.',
    },
    en: {
      title: 'LM393 Voltage Comparator',
      analogy: 'Like a strict referee: watches IN+ and IN− constantly and flips OUT cleanly ON when IN+ beats IN−, or OFF otherwise.',
      summary: 'Compares two analog voltages and outputs a crisp digital decision for threshold-based automation.',
      howItWorks: 'Whenever IN+ > IN−, OUT turns high/active; when IN+ < IN−, OUT drops low. Pair with a potentiometer to tune the trigger point.',
      wiringSteps: [
        'Connect VCC (5V–12V) and shared GND.',
        'Wire a potentiometer to IN− to set the trigger threshold.',
        'Wire a sensor (LDR, NTC, soil moisture) to IN+.',
        'Connect OUT to an indicator LED (with resistor) or transistor driver.',
      ],
      commonMistakes: [
        'Setting the IN− threshold outside the sensor voltage swing so it never flips.',
        'In real hardware, LM393 is open-collector and usually needs a pull-up resistor to VCC.',
      ],
      application: 'Auto night lights, overheat alarms, line-following robot sensors.',
    },
  },
  driver_l298n: {
    vi: {
      title: 'Mô-đun điều khiển động cơ L298N (Cầu H)',
      analogy: 'Giống như "cần số tới–lùi" của ô tô: Arduino/ESP32 yếu ớt không đủ sức kéo thẳng motor, nên nó ra lệnh qua IN1/IN2 và L298N sẽ bơm dòng lớn ra OUT1/OUT2 để quay thuận, quay nghịch hoặc phanh.',
      summary: 'Mạch cầu H công suất cao cho phép đảo chiều quay và điều chỉnh tốc độ (PWM) động cơ DC bằng tín hiệu logic nhỏ.',
      howItWorks: 'Chân ENA là công tắc cho phép (hoặc PWM chỉnh tốc độ). IN1=1, IN2=0 thì motor quay thuận; IN1=0, IN2=1 thì quay nghịch; giống nhau thì dừng/phanh.',
      wiringSteps: [
        'Cấp nguồn động cơ (6V–12V) vào VS và nối GND chung với bo vi điều khiển.',
        'Nối 2 dây động cơ DC vào cặp cọc OUT1 và OUT2.',
        'Nối IN1, IN2 vào 2 chân xuất tín hiệu (hoặc công tắc/GPIO), nối ENA lên mức cao (hoặc chân PWM).',
      ],
      commonMistakes: [
        'Quên nối ENA lên mức CAO khiến motor đứng im dù IN1/IN2 đã cấp đúng.',
        'Quên nối chung GND giữa nguồn động cơ và mạch điều khiển Arduino/ESP32.',
        'Cấp điện từ chân 5V yếu của Arduino để kéo motor nặng thay vì cấp nguồn riêng vào VS.',
      ],
      application: 'Xe robot 2–4 bánh tự hành, cửa cuốn mini, băng tải đảo chiều, điều khiển tốc độ quạt DC.',
    },
    en: {
      title: 'L298N Dual H-Bridge Motor Driver',
      analogy: 'Like a car gearbox controlled by tiny buttons: weak Arduino/ESP32 pins tell IN1/IN2 what to do, and the L298N delivers heavy power to OUT1/OUT2 to spin forward, reverse, or brake.',
      summary: 'High-current H-bridge driver that lets microcontrollers reverse direction and PWM-control DC motors safely.',
      howItWorks: 'ENA enables the bridge (or takes PWM for speed). IN1=HIGH / IN2=LOW spins forward; IN1=LOW / IN2=HIGH reverses; matching states stop/brake.',
      wiringSteps: [
        'Supply motor power (6V–12V) to VS and tie GND together with your controller.',
        'Connect the two DC motor wires to OUT1 and OUT2.',
        'Drive IN1 and IN2 from GPIO/switches, and keep ENA HIGH (or PWM).',
      ],
      commonMistakes: [
        'Leaving ENA disconnected/LOW so the motor never turns.',
        'Forgetting common GND between motor battery and microcontroller.',
      ],
      application: 'Robot cars, motorized gates, reversible conveyors, DC fan speed control.',
    },
  },
  ic_74hc595: {
    vi: {
      title: 'IC Thanh ghi dịch 74HC595 (Mở rộng chân ra)',
      analogy: 'Giống như một "cầu trượt chở hàng": bạn đẩy từng kiện dữ liệu 0/1 vào bằng 1 ống duy nhất (DS), đẩy đủ lượt rồi kéo cần (LAT) là cả dãy đèn Q0–Q3 sáng đúng hàng ngay lập tức.',
      summary: 'Nhận dữ liệu nối tiếp qua 3 dây (DS, CLK, LAT) rồi xuất ra nhiều chân song song, giúp tiết kiệm chân GPIO cho Arduino/ESP32.',
      howItWorks: 'Mỗi khi chân CLK chuyển từ 0 lên 1, bit dữ liệu ở chân DS được đẩy dịch vào bên trong. Khi có xung chốt ở chân LAT, toàn bộ trạng thái mới được cập nhật ra các chân Q0–Q3.',
      wiringSteps: [
        'Nối VCC về 5V (hoặc 3.3V) và GND về cực âm (−).',
        'Nối 3 dây điều khiển: DS (dữ liệu), CLK (nhịp đẩy), LAT (chốt xuất dữ liệu) tới nút nhấn, IC 555 hoặc GPIO.',
        'Nối các chân ngõ ra Q0–Q3 qua điện trở 330Ω tới từng đèn LED để quan sát bit dịch.',
      ],
      commonMistakes: [
        'Bấm gửi xung CLK mà quên kéo chân LAT (chốt) nên nhìn bên ngoài các đèn Q0–Q3 không thay đổi.',
        'Cắm LED vào ngõ ra Q mà quên điện trở hạn dòng.',
      ],
      application: 'Điều khiển dãy nhiều LED chạy đuổi, bảng LED 7 đoạn nhiều số, mở rộng ngõ ra cho Arduino/ESP32.',
    },
    en: {
      title: '74HC595 Shift Register IC',
      analogy: 'Like a conveyor belt for bits: load 0s and 1s single-file through DS using CLK pulses, then pull the LAT lever to display them all on Q0–Q3 at once.',
      summary: 'Expands microcontroller output pins using only 3 signal wires (serial-in, parallel-out).',
      howItWorks: 'Each rising edge on CLK shifts the bit at DS down the internal register. A pulse on LAT latches those stored bits onto outputs Q0–Q3.',
      wiringSteps: [
        'Connect VCC to 3.3V–5V and GND to negative (−).',
        'Wire DS (data), CLK (shift clock), and LAT (latch) to switches, a 555 timer, or MCU pins.',
        'Connect Q0–Q3 through 330Ω resistors to LEDs to watch the pattern shift.',
      ],
      commonMistakes: [
        'Clocking data into DS/CLK without pulsing LAT, so outputs never visibly update.',
        'Forgetting current-limiting resistors on the output LEDs.',
      ],
      application: 'LED chasers, multi-digit 7-segment displays, GPIO pin expansion.',
    },
  },
  ic_cd4017: {
    vi: {
      title: 'IC Đếm thập phân CD4017 (Đèn chạy đuổi)',
      analogy: 'Giống như "đèn sân khấu xoay vòng": cứ mỗi tiếng vỗ tay (xung CLK), ánh đèn lại nhảy sang người tiếp theo từ Q0 → Q1 → Q2 → Q3 rồi quay lại từ đầu.',
      summary: 'Nhận từng xung nhịp vào chân CLK và bật lần lượt từng ngõ ra duy nhất mỗi bước, cực hợp làm đèn chạy đuổi.',
      howItWorks: 'Cấp nguồn VDD/VSS. Mỗi cạnh lên của xung CLK (thường từ IC 555 hoặc nút nhấn) sẽ đẩy mức CAO sang ngõ Q kế tiếp. Kéo chân RST lên CAO để đưa đếm về lại Q0.',
      wiringSteps: [
        'Nối VDD về nguồn dương (5V–12V) và VSS về cực âm (GND).',
        'Nối chân CLK tới ngõ OUT của IC 555 (hoặc nút nhấn) để cấp nhịp đếm.',
        'Nối chân RST về GND để đếm liên tục (hoặc nối nút Reset kéo lên VDD khi muốn đặt lại về Q0).',
        'Nối các chân Q0–Q3 qua điện trở hạn dòng tới dãy đèn LED.',
      ],
      commonMistakes: [
        'Bỏ lơ chân RST không nối gì dễ làm bộ đếm bị Reset ngẫu nhiên ngoài đời thực.',
        'Đấu trực tiếp nhiều LED chung 1 chiều hoặc quên điện trở hạn dòng.',
      ],
      application: 'Đèn trang trí chạy đuổi, đèn giao thông đơn giản, bộ chọn kênh tuần tự, trò chơi xúc xắc điện tử.',
    },
    en: {
      title: 'CD4017 Decade Counter IC',
      analogy: 'Like a spotlight hopping across dancers: every clap (CLK pulse) moves the lit output one step forward — Q0 → Q1 → Q2 → Q3 — then wraps back around.',
      summary: 'Steps a single active HIGH output sequentially on each clock pulse — the classic LED chaser chip.',
      howItWorks: 'Powered via VDD/VSS. Each rising edge on CLK advances the active Q output. Pulling RST high resets immediately back to Q0.',
      wiringSteps: [
        'Connect VDD to 5V–12V and VSS to GND.',
        'Drive CLK from an NE555 OUT pin or a push button.',
        'Tie RST to GND for normal counting (or use a button to pull it high to reset).',
        'Connect Q0–Q3 through resistors to LEDs.',
      ],
      commonMistakes: [
        'Leaving RST floating in real hardware causes random resets.',
        'Forgetting series resistors on the output LEDs.',
      ],
      application: 'LED chasers, simple traffic light sequencers, electronic dice.',
    },
  },
  ic_cd4511: {
    vi: {
      title: 'IC Giải mã BCD sang LED 7 đoạn CD4511',
      analogy: 'Giống như một "phiên dịch viên": bạn chỉ cần đưa mã nhị phân 4 dây (A, B, C, D) như "0101", nó tự bật đúng 7 thanh đèn a–g để hiện số "5" rõ nét.',
      summary: 'Chuyển đổi mã số nhị phân 4 bit (BCD từ 0 đến 9) thành tín hiệu điều khiển trực tiếp LED 7 đoạn loại Cathode chung.',
      howItWorks: 'Cấp nguồn VDD/VSS. Tổ hợp mức CAO/THẤP trên 4 chân A (1), B (2), C (4), D (8) sẽ tự thắp sáng các đoạn a–g tương ứng với chữ số thập phân từ 0 đến 9.',
      wiringSteps: [
        'Nối VDD về 5V và VSS về GND.',
        'Nối 4 công tắc (hoặc chân xuất tín hiệu MCU) vào A, B, C, D theo trọng số 1-2-4-8.',
        'Nối 7 chân ngõ ra a, b, c, d, e, f, g qua điện trở 330Ω vào các chân tương ứng của LED 7 đoạn (Cathode chung).',
      ],
      commonMistakes: [
        'Dùng nhầm LED 7 đoạn Anode chung thay vì Cathode chung khiến số hiển thị bị đảo ngược hoặc không sáng.',
        'Nhập mã BCD lớn hơn 9 (1010–1111) sẽ làm các thanh đèn tắt trắng (đúng đặc tính của CD4511).',
      ],
      application: 'Bảng đếm số thứ tự, đồng hồ số, bộ hiển thị cân/bộ đếm sản phẩm.',
    },
    en: {
      title: 'CD4511 BCD to 7-Segment Decoder',
      analogy: 'Like a translator: feed it a 4-wire binary code (A, B, C, D) like "0101", and it lights up the exact bars a–g to draw the digit "5".',
      summary: 'Converts a 4-bit BCD number (0–9) into segment signals for a common-cathode 7-segment display.',
      howItWorks: 'Binary weights on A (1), B (2), C (4), and D (8) automatically drive segments a–g to display digits 0 through 9.',
      wiringSteps: [
        'Connect VDD to 5V and VSS to GND.',
        'Drive A, B, C, D from 4 switches or microcontroller pins.',
        'Connect outputs a–g through 330Ω resistors to a common-cathode 7-segment display.',
      ],
      commonMistakes: [
        'Using a common-anode 7-segment display instead of common-cathode.',
        'Input values above 9 (10–15) intentionally blank all segments on a CD4511.',
      ],
      application: 'Digital counters, scoreboards, numeric readouts.',
    },
  },
  reg_78xx: {
    vi: {
      title: 'IC Ổn áp tuyến tính LM78xx (7805 / 7809 / 7812)',
      analogy: 'Giống như "van giảm áp nước": dù áp suất đầu vào dao động mạnh từ 9V đến 15V, nước đi ra sau van lúc nào cũng giữ đều chằn chặn 5V (với 7805) để không làm hỏng mạch.',
      summary: 'Hạ và giữ ổn định điện áp DC cố định (thường 5V cho Arduino/cảm biến) từ nguồn pin hoặc adapter áp cao hơn.',
      howItWorks: 'Cần điện áp chân IN cao hơn điện áp đầu ra tối thiểu ~2V (ví dụ 7805 cần vào ≥ 7V). Phần điện áp dư được chuyển thành nhiệt nên ngoài đời hay gắn tản nhiệt nhôm.',
      wiringSteps: [
        'Nối nguồn DC áp cao hơn (ví dụ 9V–12V) vào chân IN.',
        'Nối chân GND về cực âm (−) chung cho cả đầu vào lẫn đầu ra.',
        'Lấy nguồn ổn định từ chân OUT cấp cho mạch 5V / Arduino / cảm biến.',
        'Nên mắc thêm 2 tụ lọc ở hai bên IN–GND và OUT–GND để nguồn thật phẳng.',
      ],
      commonMistakes: [
        'Đưa 5V vào đầu IN của 7805 và mong ra đủ 5V — thực tế sẽ bị tụt áp còn ~3V–3.5V.',
        'Cắm ngược chân IN và OUT khiến IC nóng rực và hỏng ngay.',
      ],
      application: 'Tạo nguồn 5V ổn định từ pin 9V/ắc quy 12V cho Arduino, cảm biến, mạch số.',
    },
    en: {
      title: 'LM78xx Linear Voltage Regulator (7805/7812)',
      analogy: 'Like a pressure-reducing valve in a water pipe: whether incoming pressure bounces between 9V and 15V, outgoing pressure stays steady at 5V (for 7805).',
      summary: 'Steps down and locks a higher DC voltage to a clean fixed rail (commonly 5V or 12V).',
      howItWorks: 'Requires IN to sit at least ~2V above the regulated OUT voltage. Extra voltage burns off as heat.',
      wiringSteps: [
        'Connect the higher DC input (e.g. 9V–12V) to IN.',
        'Tie GND to the shared negative rail for both input and output.',
        'Take clean regulated voltage from OUT to power 5V chips/sensors.',
        'Add smoothing capacitors from IN→GND and OUT→GND in real circuits.',
      ],
      commonMistakes: [
        'Feeding only 5V into a 7805 — headroom dropout leaves OUT around 3V–3.5V.',
        'Swapping IN and OUT pins destroys the regulator.',
      ],
      application: 'Clean 5V rails from 9V batteries or 12V adapters.',
    },
  },
  reg_3v3: {
    vi: {
      title: 'IC Ổn áp 3.3V (AMS1117-3.3 / LD1117)',
      analogy: 'Phiên bản "nhẹ tay hơn" của họ 78xx: chuyên hạ nguồn 5V (như cổng USB) xuống đúng 3.3V êm ái cho ESP32, thẻ nhớ SD và màn hình OLED.',
      summary: 'Hạ áp chênh lệch thấp (LDO) từ 4.5V–12V xuống nguồn 3.3V ổn định để nuôi các module Wi-Fi/cảm biến nhạy cảm.',
      howItWorks: 'Chỉ cần điện áp vào lớn hơn khoảng 1.1V–1.2V so với 3.3V là đã ổn áp tốt (dùng rất hợp với nguồn USB 5V).',
      wiringSteps: [
        'Nối nguồn 5V (từ USB hoặc 7805) vào chân IN.',
        'Nối chân GND về mass chung.',
        'Lấy nguồn 3.3V từ chân OUT nuôi ESP32, microSD, OLED hoặc cảm biến 3.3V.',
      ],
      commonMistakes: [
        'Cấp nguồn 12V–24V trực tiếp vào AMS1117 kéo tải ESP32 dễ làm IC quá nóng (nên hạ qua 5V trước).',
        'Quên nối chung chân GND giữa đầu vào và đầu ra.',
      ],
      application: 'Nguồn 3.3V cho ESP32/ESP8266, thẻ microSD, module RF, OLED.',
    },
    en: {
      title: '3.3V LDO Regulator (AMS1117 / LD1117)',
      analogy: 'The gentle cousin of the 7805: drops 5V USB power smoothly down to the exact 3.3V needed by ESP32, OLEDs, and microSD cards.',
      summary: 'Low-dropout linear regulator supplying a stable 3.3V rail from 5V or slightly higher DC sources.',
      howItWorks: 'Needs only ~1.1V–1.2V headroom above 3.3V, making it ideal right after a 5V USB port.',
      wiringSteps: [
        'Connect 5V input to IN.',
        'Tie GND to shared circuit ground.',
        'Power 3.3V modules (ESP32, SD, OLED) from OUT.',
      ],
      commonMistakes: [
        'Feeding 12V+ straight into an AMS1117 powering high-current Wi-Fi boards causes overheating.',
        'Forgetting to tie input and output grounds together.',
      ],
      application: '3.3V supplies for ESP32, microSD, RF modules, and sensors.',
    },
  },
  optocoupler: {
    vi: {
      title: 'Cách ly quang Optocoupler (PC817)',
      analogy: 'Giống như "nháy đèn pin qua tấm kính": bên này bật đèn LED vô hình, bên kia có mắt thần nhìn thấy ánh sáng liền đóng mạch — hai bên truyền lệnh cho nhau mà không chạm một sợi dây đồng nào!',
      summary: 'Truyền tín hiệu điều khiển qua ánh sáng bên trong chip để cách ly hoàn toàn mạch điện tử áp thấp (Arduino/ESP32) khỏi mạch nhiễu/áp cao.',
      howItWorks: 'Bên phát là LED hồng ngoại (chân 1(A) – 2(K)). Khi có dòng chạy qua LED, ánh sáng chiếu vào phototransistor bên thu làm thông mạch giữa chân 4(C) và 3(E).',
      wiringSteps: [
        'Phía điều khiển (trái): nối tín hiệu qua điện trở hạn dòng 220Ω–1kΩ vào 1(A), và 2(K) về GND phía điều khiển.',
        'Phía nhận (phải): nối 4(C) vào phía tải/chân pull-up của mạch thứ hai, và 3(E) về GND phía thứ hai.',
        'Không cần nối chung 2 dây GND nếu muốn giữ cách ly điện hoàn toàn.',
      ],
      commonMistakes: [
        'Cắm thẳng nguồn 5V–12V vào chân 1(A)–2(K) mà không có điện trở hạn dòng sẽ làm cháy LED bên trong.',
        'Nhầm phía phát (1-2) với phía thu (4-3).',
      ],
      application: 'Cách ly ngõ vào/ra PLC, bảo vệ Arduino/ESP32 khỏi nhiễu động cơ và mạch công suất cao.',
    },
    en: {
      title: 'Optocoupler (PC817 Optical Isolator)',
      analogy: 'Like blinking a flashlight through a glass window: one side shines an invisible LED and the other side senses it to close a switch — passing signals with zero copper connection.',
      summary: 'Transfers control signals using internal light to electrically isolate delicate logic from noisy or high-voltage circuits.',
      howItWorks: 'Current from 1(A) to 2(K) lights an internal IR LED, which switches on the phototransistor between 4(C) and 3(E).',
      wiringSteps: [
        'Input side: drive 1(A) through a 220Ω–1kΩ resistor and return 2(K) to input GND.',
        'Output side: wire 4(C) to the target load/pull-up and 3(E) to output GND.',
        'Keep the two grounds separate whenever you want true galvanic isolation.',
      ],
      commonMistakes: [
        'Powering pins 1(A)–2(K) without a current-limiting resistor burns the internal LED.',
        'Mixing up the LED side (1-2) and transistor side (4-3).',
      ],
      application: 'PLC isolated I/O, protecting MCUs from motor spikes and high-voltage stages.',
    },
  },
  mosfet_n: {
    vi: {
      title: 'MOSFET kênh N (Khóa điện tử dòng lớn)',
      analogy: 'Giống như "cửa xả nước thủy điện" đóng mở bằng tĩnh điện: không cần tốn sức bơm dòng vào chân G, chỉ cần đặt mức điện áp đủ cao ở chân G là kênh D → S mở toang cho dòng cực lớn chạy qua mà ít bị nóng.',
      summary: 'Công tắc bán dẫn hiệu suất cao để đóng/ngắt tải nặng (motor DC, dải LED 12V, thanh nhiệt) ở phía cực âm (low-side).',
      howItWorks: 'Khi điện áp chân Gate (G) cao hơn Source (S) vượt ngưỡng Vgs (thường 2V–5V), kênh giữa Drain (D) và Source (S) dẫn điện với điện trở rất nhỏ.',
      wiringSteps: [
        'Nối Source (S) về cực âm / GND.',
        'Nối Drain (D) vào cực âm của tải (cực dương tải nối nguồn +).',
        'Nối tín hiệu điều khiển vào Gate (G); ngoài đời nên gắn thêm điện trở kéo xuống 10kΩ từ G về S để tắt gọn.',
      ],
      commonMistakes: [
        'Quên nối điện trở kéo xuống (pull-down) ở chân G khiến MOSFET tự bật lung tung khi thả nổi.',
        'Dùng MOSFET thường (Vgs ngưỡng cao) cho ESP32 3.3V khiến nó chỉ mở hé và rất nóng.',
      ],
      application: 'PWM chỉnh tốc độ động cơ DC, làm mờ dải LED 12V, đóng cắt tải dòng lớn thay relay cơ.',
    },
    en: {
      title: 'N-Channel MOSFET',
      analogy: 'Like a voltage-controlled floodgate: practically zero current flows into Gate (G), yet lifting its voltage swings D → S wide open for heavy loads with very little heat.',
      summary: 'High-efficiency electronic switch ideal for low-side switching of motors, LED strips, and solenoids.',
      howItWorks: 'When Gate (G) exceeds Source (S) by the threshold voltage Vgs, Drain (D) connects cleanly to Source (S).',
      wiringSteps: [
        'Tie Source (S) to GND.',
        'Connect Drain (D) to the negative side of your load (load positive goes to VCC).',
        'Drive Gate (G) from your control signal (add a 10kΩ pull-down resistor G→S in real builds).',
      ],
      commonMistakes: [
        'Leaving Gate floating makes the MOSFET turn ON unpredictably.',
        'Using a high-Vgs MOSFET directly on 3.3V logic pins keeps it half-open and hot.',
      ],
      application: 'DC motor PWM speed control, 12V LED dimming, solid-state switching.',
    },
  },
  mosfet_p: {
    vi: {
      title: 'MOSFET kênh P (Đóng cắt phía nguồn dương)',
      analogy: 'Ngược lại với MOSFET kênh N: nó đóng vai "cổng chắn ở đầu nguồn (+)" — kéo chân G thấp xuống hơn chân S thì dòng mới tràn từ S sang D xuống tải.',
      summary: 'Khóa bán dẫn đóng cắt ở phía dây Dương (high-side) và làm mạch chống cắm ngược pin cực ít sụt áp.',
      howItWorks: 'Đặt chân Source (S) ở nguồn dương (+). Khi điện áp Gate (G) thấp hơn Source (S) đủ ngưỡng (kéo về GND), kênh S → D dẫn điện cấp nguồn cho tải.',
      wiringSteps: [
        'Nối Source (S) lên nguồn dương (+).',
        'Nối Drain (D) vào cực dương của tải (cực âm tải về GND).',
        'Muốn BẬT tải thì kéo chân Gate (G) xuống mức THẤP (GND); muốn TẮT thì đưa G lên ngang mức S (+).',
      ],
      commonMistakes: [
        'Đấu nhầm theo kiểu kênh N (nối S về GND) khiến MOSFET không khóa được.',
        'Quên rằng kéo G xuống THẤP mới là BẬT đối với kênh P.',
      ],
      application: 'Mạch cắt nguồn nhánh phía dương (high-side switch), chống cắm ngược nguồn pin ít tổn hao.',
    },
    en: {
      title: 'P-Channel MOSFET',
      analogy: 'The mirror image of an N-Channel MOSFET: it guards the positive (+) supply rail — pulling Gate (G) LOWER than Source (S) opens the gate from S to D.',
      summary: 'Efficient high-side electronic switch and low-loss reverse-polarity protector.',
      howItWorks: 'Connect Source (S) to positive supply. Pulling G below S by the threshold voltage turns S → D ON.',
      wiringSteps: [
        'Connect Source (S) to positive (+).',
        'Connect Drain (D) to the positive side of your load (load negative to GND).',
        'Pull Gate (G) LOW to turn ON; hold Gate equal to Source (+) to turn OFF.',
      ],
      commonMistakes: [
        'Wiring Source to GND like an N-channel device.',
        'Forgetting that P-channel switches are active-LOW on the Gate.',
      ],
      application: 'High-side load power switching, battery reverse-polarity protection.',
    },
  },
  scr: {
    vi: {
      title: 'SCR / Thyristor (Khóa tự giữ 1 chiều)',
      analogy: 'Giống như "cái bẫy chuột một chiều": chỉ cần chạm nhẹ 1 xung vào chân kích G là cửa A → K sập mở và TỰ GIỮ LUÔN dù bạn đã thả tay khỏi G — chỉ nhả ra khi ngắt điện nguồn!',
      summary: 'Linh kiện bán dẫn tự chốt dùng đóng cắt dòng một chiều (hoặc nửa chu kỳ AC) công suất lớn bằng xung kích nhỏ.',
      howItWorks: 'Bình thường chặn dòng A → K. Khi có dòng kích nhỏ vào chân Gate (G) và A dương hơn K, SCR dẫn và giữ nguyên trạng thái dẫn cho đến khi dòng qua A–K tụt về 0.',
      wiringSteps: [
        'Nối Anode (A) về phía dương qua tải.',
        'Nối Cathode (K) về cực âm / GND.',
        'Kích một xung nhỏ qua điện trở vào chân Gate (G) để chốt mở SCR; muốn tắt phải ngắt nguồn tải.',
      ],
      commonMistakes: [
        'Bấm thả nút ở chân G mà thắc mắc sao đèn vẫn sáng hoài — đó chính là tính năng "tự giữ" đặc trưng của SCR!',
      ],
      application: 'Mạch báo trộm tự kêu mãi cho tới khi tắt nguồn chính, bộ sạc ắc quy, chỉnh lưu có điều khiển.',
    },
    en: {
      title: 'SCR / Thyristor (Latching Switch)',
      analogy: 'Like a one-way latch: a brief tap on Gate (G) snaps A → K open and it STAYS locked ON even after you let go — until main power is interrupted.',
      summary: 'Latching semiconductor switch for DC power control and half-wave AC control using tiny trigger pulses.',
      howItWorks: 'Blocks current until Gate (G) receives a trigger while A > K. Once triggered, it latches ON until load current drops back to zero.',
      wiringSteps: [
        'Wire Anode (A) toward the positive side through your load.',
        'Tie Cathode (K) to negative / GND.',
        'Pulse Gate (G) through a resistor to latch ON; cut main power to turn OFF.',
      ],
      commonMistakes: [
        'Expecting the load to turn off immediately when releasing the Gate button — latching is normal SCR behavior!',
      ],
      application: 'Latching alarm circuits, battery chargers, controlled rectifiers.',
    },
  },
  triac: {
    vi: {
      title: 'TRIAC (Công tắc điện xoay chiều AC)',
      analogy: 'Giống như "hai cái SCR đấu lưng nhau" để điều khiển được cả hai chiều tới–lui của dòng điện 220V AC — linh hồn của mọi nút vặn dimmer đèn và quạt trần.',
      summary: 'Linh kiện bán dẫn đóng cắt dòng điện xoay chiều (AC) theo cả hai nửa chu kỳ bằng xung kích nhỏ ở chân Gate (G).',
      howItWorks: 'Khi kích xung vào chân G, TRIAC mở dẫn điện qua lại giữa MT1 và MT2 (không cần phân biệt âm dương). Khi dòng AC qua điểm 0, nó tự ngắt nếu không còn kích.',
      wiringSteps: [
        'Mắc nối tiếp cặp chân MT1 – MT2 trên dây nóng (L) đi tới tải AC (đèn, quạt).',
        'Cấp xung điều khiển (thường qua Opto-Triac MOC3021 ngoài đời) vào chân Gate (G).',
      ],
      commonMistakes: [
        'Đấu trực tiếp Arduino/ESP32 vào chân Gate của TRIAC đang dính điện lưới 220V AC — cực kỳ nguy hiểm!',
      ],
      application: 'Mạch điều chỉnh độ sáng đèn sợi đốt (dimmer), chỉnh tốc độ quạt AC, rơ-le bán dẫn SSR.',
      safetyNote: 'Với mạch 220V AC ngoài đời thực, bắt buộc cách ly phần điều khiển bằng Opto-Triac và ngắt CB khi thao tác!',
    },
    en: {
      title: 'TRIAC (AC Electronic Switch)',
      analogy: 'Like two SCRs sitting back-to-back so they can handle BOTH directions of alternating current — the secret inside light dimmers and AC fan speed dials.',
      summary: 'Bidirectional semiconductor switch that controls AC loads smoothly on both half-cycles via a small Gate pulse.',
      howItWorks: 'A trigger on G conducts current both ways between MT1 and MT2, resetting automatically at each AC zero-crossing when untriggered.',
      wiringSteps: [
        'Wire MT1 and MT2 in series on the Live (L) path to the AC load.',
        'Trigger Gate (G) via an isolated driver (e.g. MOC3021 opto-triac in real hardware).',
      ],
      commonMistakes: [
        'Connecting a microcontroller directly to a mains-live TRIAC gate without optical isolation.',
      ],
      application: 'AC light dimmers, ceiling fan speed controllers, solid-state relays (SSR).',
      safetyNote: 'Always use optical isolation and disconnect the breaker before handling real 220V AC TRIACs.',
    },
  },
  bridge_rectifier: {
    vi: {
      title: 'Cầu Diode chỉnh lưu (Bridge Rectifier)',
      analogy: 'Giống như "người điều phối giao thông": điện AC cứ chạy đi rồi chạy lại lung tung hai chiều, qua cầu diode sẽ được uốn lại hết để đi đều theo đúng 1 chiều (+) ra (−).',
      summary: 'Gộp sẵn 4 con diode thành 1 khối để biến điện xoay chiều (AC) thành điện một chiều (DC) cấp cho nguồn mạch.',
      howItWorks: 'Nối 2 dây AC vào cặp chân sóng (~1, ~2). Dù dòng AC đổi chiều liên tục, cực (+) luôn ra dòng dương và cực (−) luôn là đường hồi âm (sụt áp ~1.4V).',
      wiringSteps: [
        'Nối 2 đầu ra cuộn thứ cấp biến áp (hoặc nguồn AC áp thấp) vào hai chân ~1 và ~2.',
        'Nối chân (+) ra đầu dương tụ lọc nguồn và tải DC.',
        'Nối chân (−) về đầu âm tụ lọc nguồn và GND mạch DC.',
      ],
      commonMistakes: [
        'Mắc nhầm dây AC vào chân (+) và (−) có thể làm nổ tụ lọc và hỏng cầu diode.',
        'Quên mắc tụ hóa lọc phẳng phía sau khiến nguồn DC vẫn bị nhấp nháy mạnh.',
      ],
      application: 'Bộ nguồn biến áp AC → DC cho amply, mạch sạc, mạch điều khiển 12V/24V.',
      safetyNote: 'Nếu chỉnh lưu trực tiếp điện lưới 220V AC ngoài đời thực, điện áp DC sau tụ lên tới ~310V cực kỳ nguy hiểm!',
    },
    en: {
      title: 'Bridge Rectifier',
      analogy: 'Like a clever traffic roundabout: alternating AC current swings back and forth, and the bridge steers both directions out neatly as one-way (+) to (−) DC.',
      summary: 'Combines 4 diodes in one package to convert AC into pulsing DC power.',
      howItWorks: 'Feed AC into ~1 and ~2. Regardless of AC polarity, (+) stays positive and (−) stays negative (~1.4V drop).',
      wiringSteps: [
        'Connect AC transformer outputs to ~1 and ~2.',
        'Connect (+) to your smoothing capacitor positive and DC load.',
        'Connect (−) to capacitor negative and circuit GND.',
      ],
      commonMistakes: [
        'Connecting AC directly across (+) and (−).',
        'Omitting a smoothing capacitor leaves heavy ripple voltage.',
      ],
      application: 'AC-to-DC power supplies, amplifiers, 12V/24V control panels.',
      safetyNote: 'Rectified 220V mains reaches ~310V DC — always use caution with high-voltage supplies.',
    },
  },
  ac_plug_1p: {
    vi: {
      title: 'Phích cắm điện AC 1 pha (Đực)',
      analogy: 'Giống như đầu phích cắm của quạt máy hay nồi cơm điện trong nhà: nhận điện từ ổ cắm tường để cấp vào thiết bị.',
      summary: 'Đầu kết nối nguồn xoay chiều 1 pha 220V AC chuẩn 3 chân (L - dây nóng, N - dây nguội, PE - tiếp địa bảo vệ vỏ).',
      howItWorks: 'Khi nối tới nguồn 1 pha hoặc ổ cắm tương ứng, truyền tiếp điện L, N và đường nối đất an toàn PE vào mạch thiết bị.',
      wiringSteps: [
        'L nối dây Nóng (đỏ/nâu), N nối dây Nguội (xanh dương/đen).',
        'PE nối dây Tiếp địa màu vàng-xanh vào vỏ kim loại hoặc cọc đất.',
      ],
      commonMistakes: [
        'Đấu chập L thẳng sang N gây ngắn mạch nhảy CB.',
        'Bỏ quên dây tiếp địa PE đối với thiết bị vỏ kim loại ngoài đời thực.',
      ],
      application: 'Đầu cấp nguồn cho đèn, quạt, máy bơm 1 pha, tủ điện nhỏ.',
      safetyNote: 'Ngoài đời thực tuyệt đối không chạm tay vào ngạnh kim loại khi phích đang cắm điện!',
    },
    en: {
      title: '1-Phase AC Male Plug (L / N / PE)',
      analogy: 'Just like the plug on your desk fan or rice cooker: plugs into a wall socket to bring 220V AC into your appliance.',
      summary: 'Standard 3-pin single-phase AC power plug with Live (L), Neutral (N), and Protective Earth (PE).',
      howItWorks: 'Passes L, N, and safety ground PE cleanly between an AC socket and the appliance wiring.',
      wiringSteps: [
        'Wire L to Live (brown/red) and N to Neutral (blue/black).',
        'Wire PE (green-yellow) to earth ground or metal enclosures.',
      ],
      commonMistakes: [
        'Shorting L directly to N triggers the circuit breaker.',
        'Skipping the PE ground wire on metal-bodied appliances.',
      ],
      application: 'Power cords for lamps, fans, single-phase pumps, and portable panels.',
      safetyNote: 'Never touch exposed plug prongs while energized in real life.',
    },
  },
  ac_socket_1p: {
    vi: {
      title: 'Ổ cắm điện AC 1 pha (Cái)',
      analogy: 'Giống như ổ cắm gắn trên tường nhà: lấy sẵn nguồn điện sau aptomat CB để các thiết bị khác cắm vào dùng.',
      summary: 'Cổng lấy nguồn xoay chiều 1 pha 220V AC chuẩn 3 lỗ (L, N, PE) có thể đấu sau CB/RCCB để bảo vệ.',
      howItWorks: 'Nhận điện từ CB/RCCB ở các cọc L, N, PE phía sau rồi cấp ra cho phích cắm hoặc tải gia dụng cắm vào.',
      wiringSteps: [
        'Luôn lấy nguồn qua Aptomat MCB/RCCB trước khi đưa vào L và N của ổ cắm.',
        'Nối dây tiếp địa PE về thanh nối đất (ground_pe) để chống giật.',
      ],
      commonMistakes: [
        'Cấp nguồn thẳng từ điện lưới vào ổ cắm không qua CB bảo vệ.',
        'Đấu nhầm dây nóng L vào lỗ tiếp địa PE cực kỳ nguy hiểm!',
      ],
      application: 'Ổ cắm điện gia đình, bảng điện test thiết bị, tủ điện điều khiển 1 pha.',
      safetyNote: 'Kiểm tra kỹ lỗ PE bằng bút thử điện và luôn ngắt CB trước khi đấu nối thực tế.',
    },
    en: {
      title: '1-Phase AC Female Socket (L / N / PE)',
      analogy: 'Just like a wall outlet at home: delivers breaker-protected power safely to anything plugged into it.',
      summary: 'Standard 3-slot single-phase 220V AC outlet with Live (L), Neutral (N), and Protective Earth (PE).',
      howItWorks: 'Accepts L, N, and PE from upstream MCB/RCCB protection and feeds plugged-in appliances.',
      wiringSteps: [
        'Always feed L and N through an MCB or RCCB breaker first.',
        'Connect PE to your earth bar (ground_pe) for shock protection.',
      ],
      commonMistakes: [
        'Wiring an outlet directly to mains without breaker protection.',
        'Accidentally wiring Live (L) to the PE earth terminal.',
      ],
      application: 'Household outlets, test benches, single-phase control enclosures.',
      safetyNote: 'Verify PE wiring and isolate the breaker before working on real mains outlets.',
    },
  },
  ac_plug_3p: {
    vi: {
      title: 'Phích cắm công nghiệp 3 pha (5 chân)',
      analogy: 'Giống như "phiên bản hạng nặng" của phích cắm nhà: mang cùng lúc 3 đường dây lửa mạnh mẽ (L1, L2, L3) cộng N và đất PE để kéo máy bơm hoặc motor lớn nhà xưởng.',
      summary: 'Đầu phích cắm đực chuẩn công nghiệp 380V AC (5 chân: L1, L2, L3, N, PE) dùng cho máy móc công suất cao.',
      howItWorks: 'Truyền đồng thời 3 pha lệch nhau 120° cùng dây trung tính N và tiếp địa PE.',
      wiringSteps: [
        'Nối đúng thứ tự pha L1, L2, L3 (đổi 2 pha bất kỳ sẽ làm motor 3 pha quay ngược).',
        'Nối dây trung tính vào N và dây bảo vệ vỏ máy vào PE.',
      ],
      commonMistakes: [
        'Đấu sai thứ tự pha khiến máy bơm/motor 3 pha quay ngược chiều.',
        'Để lỏng dây N hoặc PE trong hệ thống 3 pha.',
      ],
      application: 'Cấp nguồn motor 3 pha, máy nén khí, tủ điện công trường, biến tần VFD.',
      safetyNote: 'Điện 380V AC cực kỳ nguy hiểm — bắt buộc dùng CB 3P và đồ bảo hộ khi thao tác thực tế!',
    },
    en: {
      title: '3-Phase Industrial Male Plug (5-Pin)',
      analogy: 'The heavy-duty big brother of a wall plug: carries three power lanes (L1, L2, L3) plus Neutral (N) and Earth (PE) to run factory motors.',
      summary: 'Industrial 380V AC 5-pin plug (L1, L2, L3, N, PE) for high-power three-phase equipment.',
      howItWorks: 'Carries three 120°-shifted live phases along with Neutral and Protective Earth.',
      wiringSteps: [
        'Connect L1, L2, L3 in correct sequence (swapping two phases reverses motor rotation).',
        'Wire N to Neutral and PE to the equipment chassis/earth.',
      ],
      commonMistakes: [
        'Swapping phase sequence and running a pump backwards.',
        'Leaving N or PE loose on a 3-phase frame.',
      ],
      application: '3-phase motors, compressors, construction distribution boxes, VFD drives.',
      safetyNote: '380V AC is lethal — always protect with a 3-pole breaker and lockout procedures.',
    },
  },
  ac_socket_3p: {
    vi: {
      title: 'Ổ cắm công nghiệp 3 pha (5 lỗ)',
      analogy: 'Giống như "trạm tiếp xăng công nghiệp" cho máy 3 pha: đặt cố định trên tủ điện để cắm rút nhanh máy móc công suất lớn mà không phải vặn ốc từng sợi.',
      summary: 'Ổ cắm cái 380V AC chuẩn 5 lỗ (L1, L2, L3, N, PE) lắp trên tủ điện nhà xưởng, xưởng cơ khí.',
      howItWorks: 'Nhận 3 pha từ aptomat CB 3P và contactor, xuất ra cho phích cắm 3 pha cắm vào tải motor hoặc biến tần.',
      wiringSteps: [
        'Lấy nguồn 3 pha đi qua CB 3P trước khi nối vào L1, L2, L3.',
        'Nối dây trung tính N và thanh tiếp địa PE chắc chắn.',
      ],
      commonMistakes: [
        'Đấu thiếu 1 trong 3 pha gây hiện tượng mất pha làm nóng cháy động cơ.',
        'Bỏ qua CB 3P bảo vệ phía trước ổ cắm.',
      ],
      application: 'Tủ điện xưởng, ổ cắm máy hàn/máy cắt 3 pha, kết nối tạm biến tần và bơm công nghiệp.',
      safetyNote: 'Luôn kiểm tra đủ 3 pha và ngắt CB 3P trước khi rút/đấu dây thực tế!',
    },
    en: {
      title: '3-Phase Industrial Female Socket (5-Slot)',
      analogy: 'Like a heavy-duty power dock mounted on a factory panel so large 3-phase machines can plug in safely without rewiring screws.',
      summary: 'Industrial 380V AC 5-slot panel socket (L1, L2, L3, N, PE) fed from a 3-pole breaker.',
      howItWorks: 'Receives three protected phases, Neutral, and Earth to supply matching 3-phase plugs.',
      wiringSteps: [
        'Route L1, L2, L3 through a 3-pole MCB before entering the socket.',
        'Connect Neutral (N) and Protective Earth (PE) securely.',
      ],
      commonMistakes: [
        'Dropping one phase causes single-phasing that overheats 3-phase motors.',
        'Omitting upstream 3-pole breaker protection.',
      ],
      application: 'Factory panels, welders, industrial pumps, and VFD test docks.',
      safetyNote: 'Confirm all three phases and turn off the 3P breaker before servicing.',
    },
  },
  usb_type_c: {
    vi: {
      title: 'Cổng USB Type-C',
      analogy: 'Giống như "cổng đa năng quốc dân" trên điện thoại đời mới: cắm chiều nào cũng vừa, vừa sạc nguồn VBUS/GND vừa truyền dữ liệu D+/D−.',
      summary: 'Cổng kết nối hiện đại dùng cấp nguồn 5V (VBUS) và truyền dữ liệu cho bo ESP32, sạc pin và phụ kiện điện tử.',
      howItWorks: 'Chân VBUS mang điện +5V, GND là dây hồi âm. Hai chân CC1/CC2 dùng để nhận diện cáp và mức dòng sạc, còn D+/D− truyền dữ liệu USB.',
      wiringSteps: [
        'Cấp/lấy nguồn 5V giữa chân VBUS và GND.',
        'Nối D+ và D− nếu cần vẽ sơ đồ truyền dữ liệu tới vi điều khiển.',
        'Với mạch sạc/nguồn ngoài đời thực, mỗi chân CC1/CC2 nối trở 5.1kΩ về GND để báo chế độ nhận nguồn (sink).',
      ],
      commonMistakes: [
        'Để chập VBUS và GND gây sập nguồn sạc ngay lập tức.',
        'Ngoài đời quên điện trở 5.1kΩ trên CC1/CC2 khiến củ sạc nhanh PD không chịu cấp 5V.',
      ],
      application: 'Cấp nguồn 5V cho ESP32/Arduino, mạch sạc pin, cổng giao tiếp thiết bị ngoại vi.',
    },
    en: {
      title: 'USB Type-C Connector',
      analogy: 'The reversible everyday port on modern phones: carries 5V power (VBUS/GND) and USB data (D+/D−) cleanly without worrying which side is up.',
      summary: 'Modern USB-C port for 5V power delivery, configuration (CC1/CC2), and data lines.',
      howItWorks: 'VBUS carries +5V relative to GND. CC1/CC2 detect cable orientation and power role; D+/D− carry differential USB data.',
      wiringSteps: [
        'Connect +5V power between VBUS and GND.',
        'Route D+ and D− when wiring USB data paths.',
        'In real sink boards, add 5.1kΩ resistors from CC1 and CC2 to GND so smart chargers output 5V.',
      ],
      commonMistakes: [
        'Shorting VBUS to GND trips charger protection.',
        'Leaving CC1/CC2 open prevents USB-C-to-C PD chargers from enabling 5V.',
      ],
      application: 'Powering ESP32 boards, battery chargers, and modern DIY enclosures.',
    },
  },
  rj45_jack: {
    vi: {
      title: 'Cổng mạng LAN RJ45 (Ethernet 8 chân)',
      analogy: 'Giống như "cửa đón cao tốc Internet" phía sau máy tính/router: gom gọn 8 sợi dây mạng xoắn đôi để truyền dữ liệu tốc độ cao.',
      summary: 'Đầu cắm mạng Ethernet chuẩn 8 chân (TX+/TX−, RX+/RX− và các cặp BI) dùng cho thiết bị mạng, IoT có dây và PLC.',
      howItWorks: 'Mỗi cặp dây xoắn đi chung nhau (1-2, 3-6, 4-5, 7-8) giúp chống nhiễu điện từ khi kéo dây mạng xa hàng chục mét.',
      wiringSteps: [
        'Cặp phát: chân 1 (TX+) và 2 (TX−).',
        'Cặp nhận: chân 3 (RX+) và 6 (RX−).',
        'Với mạng Gigabit, dùng thêm cặp 4–5 (BI4+/−) và 7–8 (BI7+/−).',
      ],
      commonMistakes: [
        'Bấm/đấu lộn chân cặp xoắn làm rớt tốc độ hoặc không thông mạng.',
      ],
      application: 'Kết nối PLC/ESP32 Ethernet vào router, camera IP, bộ chia mạng LAN.',
    },
    en: {
      title: 'RJ45 Ethernet Jack (8-Pin LAN)',
      analogy: 'Like the highway entrance on the back of your router or PC: organizes 8 twisted wires for fast, noise-resistant network traffic.',
      summary: 'Standard 8-pin Ethernet connector with differential TX, RX, and bidirectional Gigabit pairs.',
      howItWorks: 'Twisted wire pairs (1-2, 3-6, 4-5, 7-8) cancel out electrical noise over long cable runs.',
      wiringSteps: [
        'Transmit pair: pin 1 (TX+) and pin 2 (TX−).',
        'Receive pair: pin 3 (RX+) and pin 6 (RX−).',
        'Gigabit uses pairs 4–5 (BI4+/−) and 7–8 (BI7+/−).',
      ],
      commonMistakes: [
        'Splitting or mis-ordering twisted pairs drops link speed or breaks connectivity.',
      ],
      application: 'Wired IoT/PLC networking, routers, IP cameras, switch panels.',
    },
  },
  pin_header: {
    vi: {
      title: 'Hàng chân cắm Pin Header',
      analogy: 'Giống như "cầu nối rút nhanh" giữa hai bo mạch: thay vì hàn cứng dây vào nhau, bạn cắm qua hàng chân để tháo lắp sửa chữa cực gọn.',
      summary: 'Đầu nối chân kim loại đa năng (mặc định 4 chân, có thể chỉnh 2–24 chân trong Thuộc tính) dùng nối cáp Dupont hoặc module.',
      howItWorks: 'Mỗi chân số 1, 2, 3, 4... là một điểm đấu độc lập đưa tín hiệu hoặc nguồn từ mạch chính ra ngoài.',
      wiringSteps: [
        'Chọn số chân cần dùng (từ 2 đến 24 chân) ở bảng Thuộc tính.',
        'Đánh dấu rõ thứ tự chân (ví dụ 1=VCC, 2=GND, 3=TX, 4=RX) trước khi đấu dây.',
      ],
      commonMistakes: [
        'Cắm lệch hàng chân 1 bước khiến VCC đè sang chân tín hiệu gây hỏng module.',
      ],
      application: 'Cổng nạp code UART, I2C, SPI, nối module cảm biến bằng dây Dupont.',
    },
    en: {
      title: 'Pin Header Connector',
      analogy: 'Like a neat quick-disconnect bridge between boards: plug and unplug Dupont wires in seconds instead of soldering everything permanently.',
      summary: 'Multi-pin board connector (configurable 2–24 pins in Properties) for modular wiring and programming ports.',
      howItWorks: 'Each numbered pin acts as an independent pass-through terminal for power or signals.',
      wiringSteps: [
        'Set your desired pin count (2–24) in the Properties panel.',
        'Document your pin order clearly (e.g. 1=VCC, 2=GND, 3=TX, 4=RX).',
      ],
      commonMistakes: [
        'Shifting a plug by one pin sends power straight into a signal line.',
      ],
      application: 'UART/I2C/SPI breakouts, Dupont jumper headers, modular PCBs.',
    },
  },
  terminal_block: {
    vi: {
      title: 'Domino / Cầu đấu dây Terminal Block',
      analogy: 'Giống như "trạm trung chuyển có ốc vặn": chỉ cần tuốt đầu dây nhét vào rồi vặn vít chặt lại, dây không bao giờ tuột khỏi tủ điện.',
      summary: 'Khối cầu đấu dây có ốc vít (tùy chỉnh số cực 2–24 trong Thuộc tính) giúp gom và phân phối dây nguồn/tín hiệu gọn gàng.',
      howItWorks: 'Mỗi vị trí (1, 2, 3, 4...) là một cực đấu kẹp cơ khí tách biệt hoàn toàn với cực bên cạnh.',
      wiringSteps: [
        'Chọn số cực phù hợp với số dây cần nối ở bảng Thuộc tính.',
        'Đấu gom các dây cùng nhóm (ví dụ cực 1=+24V, cực 2=0V, cực 3–4=cảm biến) cho dễ bảo trì.',
      ],
      commonMistakes: [
        'Vặn ốc lỏng làm tiếp xúc kém, phát sinh tia lửa và nóng đầu domino ngoài đời thực.',
      ],
      application: 'Tủ điện PLC, hộp nối nguồn 12V/24V/220V, đấu dây ra cảm biến công nghiệp.',
    },
    en: {
      title: 'Screw Terminal Block',
      analogy: 'Like a tidy junction station with screws: strip a wire, clamp it down, and it stays rock-solid inside any control box.',
      summary: 'Multi-pole screw connector block (configurable 2–24 poles in Properties) for neat, serviceable wiring.',
      howItWorks: 'Each numbered pole is an insulated mechanical clamp independent from its neighbors.',
      wiringSteps: [
        'Choose the number of poles needed in the Properties panel.',
        'Group wires logically (e.g. 1=+24V, 2=0V, 3–4=sensors) for easy troubleshooting.',
      ],
      commonMistakes: [
        'Leaving terminal screws loose creates high resistance and overheating.',
      ],
      application: 'PLC cabinets, power distribution boxes, field sensor terminations.',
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
