package order

func (o Order) Total(ok bool) int {
	if ok {
		return 1
	}
	return 0
}

func (o Order) Discount(ok bool) int {
	if ok {
		return 1
	}
	return 0
}
