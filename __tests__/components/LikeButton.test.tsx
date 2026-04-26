import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { LikeButton } from "@/components/LikeButton";

describe("LikeButton", () => {
  it("renders the like count", () => {
    const onClick = jest.fn();
    render(<LikeButton isLiked={false} likeCount={42} onClick={onClick} />);
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it('has aria-label "Like" when not liked', () => {
    render(<LikeButton isLiked={false} likeCount={0} onClick={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Like" })).toBeInTheDocument();
  });

  it('has aria-label "Unlike" when liked', () => {
    render(<LikeButton isLiked={true} likeCount={1} onClick={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Unlike" })).toBeInTheDocument();
  });

  it("calls onClick when clicked", () => {
    const onClick = jest.fn();
    render(<LikeButton isLiked={false} likeCount={0} onClick={onClick} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("displays 0 as the like count", () => {
    render(<LikeButton isLiked={false} likeCount={0} onClick={jest.fn()} />);
    expect(screen.getByText("0")).toBeInTheDocument();
  });

  it("displays large like counts correctly", () => {
    render(<LikeButton isLiked={false} likeCount={9999} onClick={jest.fn()} />);
    expect(screen.getByText("9999")).toBeInTheDocument();
  });
});
