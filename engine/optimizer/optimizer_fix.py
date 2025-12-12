# BACKTEST ENGINE FIX
# Problem: Position size ve PnL hesaplaması yanlış

def run_backtest(df, params, config):
    """Run backtest with FIXED position sizing"""
    balance = config["initial_balance"]
    initial_balance = balance
    position = None
    trades = []
    equity_curve = [balance]
    
    leverage = config["leverage"]
    trading_mode = config["trading_mode"]
    allow_short = config["allow_short"]
    funding_rate = config["funding_rate"]
    maker_fee = config["maker_fee"]
    taker_fee = config["taker_fee"]
    
    funding_intervals = 0
    
    for i in range(len(df)):
        row = df.iloc[i]
        
        # Funding fee for futures
        if trading_mode == "futures" and position is not None:
            funding_intervals += 1
            if funding_intervals >= 8:
                funding_fee = position['size'] * funding_rate
                balance -= funding_fee
                funding_intervals = 0
        
        # Entry logic
        if position is None:
            entry_signal = False
            direction = "long"
            
            # Entry signals (same as before)
            if params['entry_mode'] == 0:
                if row['rsi'] < params['rsi_oversold']:
                    entry_signal = True
                    direction = "long"
                elif allow_short and row['rsi'] > params['rsi_overbought']:
                    entry_signal = True
                    direction = "short"
            # ... other entry modes
            
            if entry_signal:
                # ✅ FIX: Calculate position size correctly
                position_size_usdt = calculate_position_size(balance, config)
                
                # ✅ FIX: Don't use leverage for position value calculation
                if trading_mode == "futures":
                    # Margin required
                    margin_required = position_size_usdt
                    # Position value with leverage
                    position_value_usdt = position_size_usdt * leverage
                else:
                    # Spot: no leverage
                    margin_required = position_size_usdt
                    position_value_usdt = position_size_usdt
                
                # Check if we have enough balance
                if margin_required > balance:
                    continue
                
                # Calculate entry fee
                entry_fee = position_value_usdt * taker_fee
                
                # ✅ FIX: Deduct margin + fee from balance
                balance -= (margin_required + entry_fee)
                
                # Calculate quantity (how many coins)
                quantity = position_value_usdt / row['close']
                
                position = {
                    'entry_price': row['close'],
                    'entry_index': i,
                    'direction': direction,
                    'quantity': quantity,  # ✅ FIX: Store quantity
                    'margin': margin_required,
                    'position_value': position_value_usdt,
                    'stop_loss': row['close'] - (row['atr'] * params['atr_sl_mult']) if direction == "long" else row['close'] + (row['atr'] * params['atr_sl_mult']),
                    'take_profit': row['close'] + (row['atr'] * params['atr_tp_mult']) if direction == "long" else row['close'] - (row['atr'] * params['atr_tp_mult']),
                }
        
        # Exit logic
        elif position is not None:
            exit_signal = False
            exit_price = row['close']
            exit_reason = "signal"
            
            direction = position['direction']
            
            # Check stop loss and take profit
            if direction == "long":
                if row['low'] <= position['stop_loss']:
                    exit_signal = True
                    exit_price = position['stop_loss']
                    exit_reason = "stop_loss"
                elif row['high'] >= position['take_profit']:
                    exit_signal = True
                    exit_price = position['take_profit']
                    exit_reason = "take_profit"
            else:
                if row['high'] >= position['stop_loss']:
                    exit_signal = True
                    exit_price = position['stop_loss']
                    exit_reason = "stop_loss"
                elif row['low'] <= position['take_profit']:
                    exit_signal = True
                    exit_price = position['take_profit']
                    exit_reason = "take_profit"
            
            # Check exit signals
            if not exit_signal:
                if params['entry_mode'] == 0:
                    if direction == "long" and row['rsi'] > params['rsi_overbought']:
                        exit_signal = True
                    elif direction == "short" and row['rsi'] < params['rsi_oversold']:
                        exit_signal = True
            
            if exit_signal:
                # ✅ FIX: Calculate PnL correctly
                if direction == "long":
                    # Long: profit when price goes up
                    pnl = (exit_price - position['entry_price']) * position['quantity']
                else:
                    # Short: profit when price goes down
                    pnl = (position['entry_price'] - exit_price) * position['quantity']
                
                # Calculate exit fee
                exit_value = position['quantity'] * exit_price
                exit_fee = exit_value * (maker_fee if exit_reason == "signal" else taker_fee)
                
                # ✅ FIX: Subtract exit fee from PnL
                pnl -= exit_fee
                
                # ✅ FIX: Calculate PnL percentage based on margin
                pnl_pct = (pnl / position['margin']) * 100
                
                # ✅ FIX: Return margin + PnL to balance
                balance += position['margin'] + pnl
                
                trades.append({
                    'entry_price': position['entry_price'],
                    'exit_price': exit_price,
                    'direction': direction,
                    'pnl': pnl,
                    'pnl_pct': pnl_pct,
                    'exit_reason': exit_reason,
                })
                
                equity_curve.append(balance)
                position = None
    
    # Calculate metrics
    if len(trades) == 0:
        return {
            'trades': 0,
            'total_return_percent': 0,
            'win_rate': 0,
            'max_drawdown': 0,
            'sharpe_ratio': 0,
            'final_balance': balance,
        }
    
    wins = len([t for t in trades if t['pnl'] > 0])
    win_rate = wins / len(trades)
    
    # ✅ FIX: Calculate total return correctly
    total_return = ((balance - initial_balance) / initial_balance) * 100
    
    # Calculate max drawdown
    peak = equity_curve[0]
    max_dd = 0
    for eq in equity_curve:
        if eq > peak:
            peak = eq
        dd = ((peak - eq) / peak) * 100
        if dd > max_dd:
            max_dd = dd
    
    # Calculate Sharpe ratio
    returns = [t['pnl_pct'] for t in trades]
    sharpe = (np.mean(returns) / np.std(returns)) if np.std(returns) > 0 else 0
    
    return {
        'trades': len(trades),
        'total_return_percent': total_return,
        'win_rate': win_rate,
        'max_drawdown': max_dd,
        'sharpe_ratio': sharpe,
        'final_balance': balance,
    }
