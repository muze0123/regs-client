export const vehicleTypes = [
  'M1', 'M2', 'M3', 'N1', 'N2', 'N3', 'O1', 'O2', 'O3', 'O4', 'T', 'L',
  'MA', 'MB', 'MC', 'MD', 'ME', 'NA', 'NB', 'TA', 'TB', 'TC', 'TD',
  'MD1', 'MD2', 'MD3', 'MD4', 'NB1', 'NB2',
  'passenger vehicle（乘用车）', 'Motor venicies for passengers and freight（客车）',
  'Freight motor vehicles（货车）', 'Special motor vehicles（特种车辆）', '未提及',
  '乘用汽车（automovel）', '小型客车（micro-Onibus）', '公共汽车（onibus）',
  '皮卡（caminhonete）', '卡车（caminhao）', '拖车（Reboque）', '半挂车（Semirreboque）',
  'Passenger car（乘用车）', 'Multipurpose passenger vehicle （MPV）', 'Truck（卡车）',
  'Bus（客车）', 'School bus（校车）', 'Trailer（拖车）', 'Light duty venicles',
  '多用途乘用车（MPV）', '卡车', '公共汽车', '拖车', '摩托车', '乘用车', '校车', '低速车辆（LSV）',
  '起重机 （crane）', 'T1', 'T2', 'T3', 'T4', 'Trailer（挂车）', 'Ambulance（救护车）',
  'L1', 'L2', 'R', 'L3', 'L4', 'L5', 'L6', 'L7', 'S',
  'ordinary-sized motor vehicles（普通机动车）', 'small-sized motor vehicles（小型机动车）',
  'mini-sized motor vehicles （light motor vehicles）（轻型机动车）',
  'large-sized special motor vehicles（大型特殊机动车）', 'small-sized special motor vehicles（小型特殊机动车）',
  '特种车辆', 'M1G', 'N1G', 'N/A', '私家车', '小型巴士', '巴士', '轻型货车', '中型货车',
  '重型货车', '专用车辆', '轻型车辆', '小型车辆', '普通车辆', '重型车辆', 'Semi-trailer（半挂车）',
  '中型车辆', '客车', '挂车', '低速车辆', '非道路', '不适用道路车辆', '救护车（ambulance）',
  '专用车', '不适用车辆', '不适用于车辆', '专用车（SPV）',
];

export function vehicleKey(value: string) {
  const key = value.normalize('NFKC').trim().toLowerCase();
  // The export adds the abbreviation to this English label and reverses one bilingual label.
  if (key === 'multipurpose passenger vehicle (mpv)') return 'multipurpose passenger vehicle';
  if (key === '救护车(ambulance)') return 'ambulance(救护车)';
  return key;
}
