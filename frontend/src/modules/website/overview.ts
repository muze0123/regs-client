/** 更新概览数据快照，顺序与产品官网一致。 */
export interface WebsiteOverviewItem {
  name: string;
  countryId: string;
  count: string;
  image?: string;
  flag?: string;
}

import euImage from '../../assets/website/overview-eu.jpg';
import ansiImage from '../../assets/website/overview-ansi.png';
import flagRu from 'flag-icons/flags/4x3/ru.svg';
import flagPh from 'flag-icons/flags/4x3/ph.svg';
import flagVn from 'flag-icons/flags/4x3/vn.svg';
import flagCl from 'flag-icons/flags/4x3/cl.svg';
import flagDe from 'flag-icons/flags/4x3/de.svg';
import flagCa from 'flag-icons/flags/4x3/ca.svg';

export const overviewFlags: Record<string, string> = {
  ru: flagRu,
  ph: flagPh,
  vn: flagVn,
  cl: flagCl,
  de: flagDe,
  ca: flagCa,
};

export const websiteOverview: WebsiteOverviewItem[] = [
  {
    name: "俄罗斯",
    countryId: "12",
    count: "6",
    flag: "ru",
  },
  {
    name: "菲律宾",
    countryId: "48",
    count: "63",
    flag: "ph",
  },
  {
    name: "EU",
    countryId: "4",
    count: "78",
    image: euImage,
  },
  {
    name: "越南",
    countryId: "45",
    count: "40",
    flag: "vn",
  },
  {
    name: "智利",
    countryId: "31",
    count: "56",
    flag: "cl",
  },
  {
    name: "德国",
    countryId: "43",
    count: "1",
    flag: "de",
  },
  {
    name: "加拿大",
    countryId: "89",
    count: "74",
    flag: "ca",
  },
  {
    name: "ANSI",
    countryId: "127",
    count: "2",
    image: ansiImage,
  },
];
