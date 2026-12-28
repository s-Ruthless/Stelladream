---
title: SchemaLint
summary: 医院数据库表结构与索引巡检工具，按规则扫描缺索引、字段冗余与慢查询隐患并输出整改清单。
date: 2026-09-08
tags: ['Rust', 'SQL', '数据库', '巡检']
repo: 'https://github.com/s-Ruthless'
featured: false
order: 10
---

## 项目背景

多套业务库长期迭代后表结构逐渐失控，SchemaLint 用统一规则定期体检，把风险点整理成可执行的 SQL 建议。

## 主要特性

- 表结构、索引与字符集规则扫描
- 慢查询日志关联分析
- 体检报告导出为 Markdown 与 SQL
- 支持 MySQL 与 SQL Server

> 模拟项目占位文案，用于预览多项目样式与分页，可随时删除。