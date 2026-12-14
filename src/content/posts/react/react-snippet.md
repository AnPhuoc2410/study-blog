---
title: "Simple React Snippets: Bộ Snippet Và Lệnh React Thiết Yếu"
published: 2026-10-13
description: "Bộ sưu tập snippet và lệnh React thiết yếu giúp lập trình React nhanh hơn."
image: "../images/firefly1.avif"
tags:
  - React
  - Snippets
  - VSCode
  - Frontend
category: "React"
draft: false
pinned: false
author: "An Phước"
comment: true
series: "Java Fresher: React"
seriesOrder: 4
---

# Simple React Snippets

Bộ sưu tập snippet và lệnh React thiết yếu.

## Tính năng

Chỉ có những gì bạn cần, không hơn. **Không Redux. Không React Native.**

Đơn giản là những snippet React đơn giản.

Các snippet này được chọn lọc kỹ từ việc dùng React hằng ngày của tôi. Không phải mọi thứ trong React đều có ở đây. Đây là bộ snippet chọn tay, hoạt động đúng như bạn mong đợi, chứ không chỉ là bản sao của tài liệu.

## Danh sách snippet

| Snippet | Kết quả                                       |
| ------- | --------------------------------------------- |
| `imr`   | Import React                                  |
| `imrc`  | Import React / Component                      |
| `imrd`  | Import ReactDOM                               |
| `imrs`  | Import React / useState                       |
| `imrse` | Import React / useState useEffect             |
| `impt`  | Import PropTypes                              |
| `impc`  | Import React / PureComponent                  |
| `cc`    | Class Component                               |
| `ccc`   | Class Component có Constructor                |
| `cpc`   | Class Pure Component                          |
| `ffc`   | Function Component                            |
| `sfc`   | Stateless Function Component (Arrow function) |
| `cdm`   | componentDidMount                             |
| `uef`   | useEffect Hook                                |
| `ucb`   | useCallback Hook                              |
| `cwm`   | componentWillMount                            |
| `cwrp`  | componentWillReceiveProps                     |
| `gds`   | getDerivedStateFromProps                      |
| `scu`   | shouldComponentUpdate                         |
| `cwu`   | componentWillUpdate                           |
| `cdu`   | componentDidUpdate                            |
| `cwun`  | componentWillUnmount                          |
| `cdc`   | componentDidCatch                             |
| `gsbu`  | getSnapshotBeforeUpdate                       |
| `ss`    | setState                                      |
| `ssf`   | Functional setState                           |
| `usf`   | Khai báo biến state mới bằng State Hook       |
| `ren`   | render                                        |
| `rprop` | Render Prop                                   |
| `hoc`   | Higher Order Component                        |
| `cp`    | Context Provider                              |
| `cpf`   | Class Property Function                       |

## Mở Rộng Đầy Đủ

### imr - Import React

```javascript
import * as React from "react";
```

### imrc - Import React, Component

```javascript
import * as React from "react";
import { Component } from "react";
```

### imrd - Import ReactDOM

```javascript
import ReactDOM from "react-dom";
```

### imrs - Import React, useState

```javascript
import * as React from "react";
import { useState } from "react";
```

### imrse - Import React, useState, useEffect

```javascript
import * as React from "react";
import { useState, useEffect } from "react";
```

### impt - Import PropTypes

```javascript
import PropTypes from "prop-types";
```

### impc - Import PureComponent

```javascript
import * as React from "react";
import { PureComponent } from "react";
```

### cc - Class Component

```javascript
class | extends React.Component {
  render() {
    return <div>|</div>
  }
}

export default |;
```

### ccc - Class Component có Constructor

```javascript
class | extends Component {
  constructor(props) {
    super(props);
    this.state = { | };
  }
  render() {
    return ( | );
  }
}

export default |;
```

### cpc - Class Pure Component

```javascript
class | extends PureComponent {
  state = { | },
  render() {
    return ( | );
  }
}

export default |;
```

### ffc - Function Component

```javascript
function (|) {
    return ( | );
}

export default |;
```

### sfc - Stateless Function Component (Arrow function)

```javascript
const | = props => {
  return ( | );
};

export default |;
```

### cdm - componentDidMount

```javascript
componentDidMount() {
  |
}
```

### uef - useEffect Hook

```javascript
useEffect(() => {
  |
}, []);
```

### ucb - useCallback Hook

```javascript
useCallback((val) => {
  |
}, []);
```

### cwm - componentWillMount

```javascript
//CẢNH BÁO! Sẽ bị loại bỏ từ React v17. Hãy dùng componentDidMount.
componentWillMount() {
  |
}
```

### cwrp - componentWillReceiveProps

```javascript
//CẢNH BÁO! Sẽ bị loại bỏ từ React v17. Hãy dùng lifecycle mới static getDerivedStateFromProps.
componentWillReceiveProps(nextProps) {
  |
}
```

### gds - getDerivedStateFromProps

```javascript
static getDerivedStateFromProps(nextProps, prevState) {
  |
}
```

### scu - shouldComponentUpdate

```javascript
shouldComponentUpdate(nextProps, nextState) {
  |
}
```

### cwu - componentWillUpdate

```javascript
//CẢNH BÁO! Sẽ bị loại bỏ từ React v17. Hãy dùng componentDidUpdate.
componentWillUpdate(nextProps, nextState) {
  |
}
```

### cdu - componentDidUpdate

```javascript
componentDidUpdate(prevProps, prevState) {
  |
}
```

### cwun - componentWillUnmount

```javascript
componentWillUnmount() {
  |
}
```

### cdc - componentDidCatch

```javascript
componentDidCatch(error, info) {
  |
}
```

### gsbu - getSnapshotBeforeUpdate

```javascript
getSnapshotBeforeUpdate(prevProps, prevState) {
  |
}
```

### ss - setState

```javascript
this.setState({ | : | });
```

### ssf - Functional setState

```javascript
this.setState(prevState => {
  return { | : prevState.| }
});
```

### usf - Khai báo biến state mới bằng State Hook

```javascript
const [|, set|] = useState();
```

_Nhấn Tab để áp dụng CamelCase cho hàm, ví dụ: [count, setCount]_

### ren - render

```javascript
render() {
  return (
    |
  );
}
```

### rprop - Render Prop

```javascript
class | extends Component {
  state = { | },
  render() {
    return this.props.render({
      |: this.state.|
    });
  }
}

export default |;
```

### hoc - Higher Order Component

```javascript
function | (|) {
  return class extends Component {
    constructor(props) {
      super(props);
    }

    render() {
      return < | {...this.props} />;
    }
  };
}
```

### cpf - Class Property Function

```javascript
  | = (e) => {
    |
  }
```

## Lệnh

### React: class to className

Đổi tất cả `class` trong JSX thành `className`. Thao tác này an toàn khi chạy nhiều lần trên bất kỳ tài liệu nào. Không cần bôi đen văn bản vì lệnh được thực thi trên toàn bộ tài liệu.

![React: class to className](https://i.imgur.com/i1ZwvOu.gif)

## Lời Cảm Ơn ❤️

Dù tôi là người viết phiên bản đầu tiên của extension này, rất nhiều người (không thể kể hết) đã góp phần làm nên diện mạo như hôm nay: từ việc cung cấp định nghĩa TypeScript đến cập nhật theo API và best practice thay đổi. Nếu bạn thích extension này, hãy cảm ơn cộng đồng React tuyệt vời.
