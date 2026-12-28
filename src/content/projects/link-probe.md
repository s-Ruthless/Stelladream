---
title: LinkProbe
summary: 多院区专线链路质量拨测工具，持续测量延迟、抖动与丢包，并在链路劣化时给出时段分布。
date: 2026-08-26
tags: ['Go', 'TCP', '监控', '链路']
repo: 'https://github.com/s-Ruthless'
featured: false
order: 11
---

## 项目背景

院区间专线间歇性抖动很难复现，LinkProbe 在两端常驻拨测，把延迟与丢包按分钟落库，方便回溯定位。

## 主要特性

- TCP / ICMP 双通道拨测
- 延迟、抖动、丢包率时序统计
- 劣化时段自动标记
- 轻量守护进程，资源占用低

> 模拟项目占位文案，用于预览多项目样式与分页，可随时删除。